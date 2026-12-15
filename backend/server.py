"""Foto 3D: servidor experimental para GPU NVIDIA, não executado no GitHub Pages.
Dependências Hunyuan3D-2 devem ser instaladas conforme projeto oficial.
"""
import io
import os
import threading

import torch
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image
from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline

app = FastAPI(title="Foto 3D Multivista")
ORIGINS = os.getenv("ALLOWED_ORIGINS", "https://bwrafael01-png.github.io").split(",")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_credentials=False, allow_methods=["POST", "GET"], allow_headers=["*"])
pipeline = None
lock = threading.Lock()

def get_pipeline():
    global pipeline
    if pipeline is None:
        if not torch.cuda.is_available():
            raise RuntimeError("O Hunyuan3D-2mv exige GPU compatível; nenhuma GPU CUDA encontrada.")
        pipeline = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(
            "tencent/Hunyuan3D-2mv", subfolder="hunyuan3d-dit-v2-mv", variant="fp16"
        )
    return pipeline

@app.get("/health")
def health():
    return {"status": "ok", "cuda": torch.cuda.is_available()}

@app.post("/generate")
def generate(images: list[UploadFile] = File(...), views: list[str] = Form(...)):
    if not 1 <= len(images) <= 4 or len(views) != len(images):
        raise HTTPException(400, "Envie de uma a quatro fotos com suas vistas.")
    keys = {"Frente": "front", "Costas": "back", "Lado esquerdo": "left", "Lado direito": "right"}
    imgs = {}
    for upload, label in zip(images, views):
        if label not in keys or keys[label] in imgs:
            raise HTTPException(400, "Vista ausente, repetida ou inválida.")
        data = upload.file.read(10 * 1024 * 1024 + 1)
        if len(data) > 10 * 1024 * 1024:
            raise HTTPException(413, "Cada imagem deve ter até 10 MB.")
        try:
            im = Image.open(io.BytesIO(data))
            im.thumbnail((1536, 1536))
            imgs[keys[label]] = im.convert("RGBA")
        except Exception:
            raise HTTPException(400, "Arquivo de imagem inválido.")
    try:
        with lock, torch.inference_mode():
            model = get_pipeline()
            # O exemplo oficial demonstra front/left/back; suporte a 'right'
            # depende da versão instalada do pipeline e requer validação.
            mesh = model(image=imgs, num_inference_steps=50,
                         octree_resolution=380, num_chunks=20000,
                         generator=torch.manual_seed(12345),
                         output_type="trimesh")[0]
            result = mesh.export(file_type="stl")
        return Response(content=result, media_type="model/stl",
                        headers={"Content-Disposition": 'attachment; filename="foto3d.stl"'})
    except RuntimeError as exc:
        raise HTTPException(503, str(exc))
    except Exception:
        raise HTTPException(500, "Falha no processamento. Consulte os logs do servidor.")
