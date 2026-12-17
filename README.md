# Foto 3D — primeira versão

## Tripo Studio gratuito (dezembro de 2026)

A página [tripo.html](./tripo.html) oferece um fluxo **sem ZeroGPU**: abrir o Tripo Studio oficial, gerar o objeto usando os créditos mensais próprios, exportar H2.5 como GLB/STL, importar o arquivo no navegador, visualizar com controles 3D e baixar STL (conversão local GLB→STL com Three.js). O app não envia o arquivo importado para servidores e não precisa de chave da API Tripo. A geração ocorre **no Tripo Studio**, não dentro do Foto 3D; o usuário precisa fazer o upload lá e trazer o arquivo para a página.

Conforme documentação oficial consultada em dezembro/2026: Free inclui **200 créditos/mês**, H2.5 custa **15 créditos por geração**, e **exportação gratuita só para H2.5**. Image Generation não tem cota gratuita; H3.5 Preview pode gerar mas exportar requer assinatura. Multi-view para 3D pode requerer plano Pro. Os limites estão sujeitos a mudança e alguns usos possuem condições de atribuição/direitos. Créditos do Studio **não** são créditos da API Tripo.

- [Créditos e preços](https://www.tripo3d.ai/product-doc/studio/getting-started/pricing-credits)
- [Guia Image to 3D e exportação](https://www.tripo3d.ai/product-doc/studio/model-generation/image-to-3d)


## Letras nítidas em relevo (v2.6)

O editor `texto.html` cria plaquinhas separadas com letras em geometria 3D real usando Three.js (`TextGeometry`). Permite ajustar altura da fonte, profundidade do relevo e espessura da base, visualizar em 3D e baixar STL sem executar IA. Pode importar um GLB do objeto e exportar objeto + plaquinha como peças separadas dentro de um STL. O gerador `direto.html` tenta compartilhar a URL do GLB da última geração via `sessionStorage` desta aba; se não estiver acessível, o usuário pode carregar o arquivo GLB manualmente.

**Limitação:** o editor ainda não grava letras diretamente em superfícies curvas nem realiza união ou subtração booleana. Exportação conjunta é lado a lado na mesa de impressão, não uma única peça fundida. Não garante reparo de malha/manufaturabilidade; confira tudo no fatiador. É uma solução para fabricar texto novo, não para recuperar automaticamente letras perdidas das fotografias.


## Login Hugging Face no Foto 3D (v2.1, experimental)

A página `direto.html` agora inclui **Entrar com Hugging Face**, via OAuth 2 Authorization Code + PKCE e cliente público CIMD em `.well-known/oauth-cimd`. Não exige senha, segredo OAuth nem token de acesso inserido manualmente. Após o login, o token de acesso de curta duração fica apenas em `sessionStorage` no navegador e é enviado ao cliente Gradio para realizar as solicitações autenticadas. Ele não é commitado no GitHub e é descartado ao clicar **Sair da conta** ou fechar a aba.

> Atenção: armazenamento na sessão do navegador não equivale a um backend confidencial, e extensões/scripts maliciosos ainda podem ter acesso à sessão. Para um aplicativo multiusuário em produção, preferir backend que proteja tokens e restrinja provedores.

A autorização pública depende de o Hugging Face aceitar o cliente CIMD e permitir requisições cross-origin ao token endpoint. O login e as gerações autenticadas **ainda não foram testados ponta a ponta** na sessão real de um usuário. Se apresentar erro, consulte a mensagem de autenticação. A cota ZeroGPU pessoal continua limitada; **autenticação não cria mais GPU nem garante acesso**.

Referências: https://huggingface.co/docs/hub/oauth e https://huggingface.co/docs/hub/spaces-oauth.


## Roteamento de três geradores (v1.7, experimental)

A página `direto.html` usa, nesta ordem:

1. `tencent/Hunyuan3D-2mv`: usa até quatro fotos e tenta exportar STL;
2. `stabilityai/stable-fast-3d`: reserva com uma foto frontal, exportação GLB;
3. `microsoft/TRELLIS.2`: terceira tentativa com uma foto frontal, exportação GLB.

Os provedores 2 e 3 são tentados **somente após falhas técnicas**, desde que a resposta anterior não indique cota ZeroGPU compartilhada esgotada. Quando a cota de GPU do Hugging Face acabar, o fluxo interrompe as tentativas e orienta a aguardar ou usar a sessão autenticada no gerador original. Isto evita prometer cotas independentes que não existem.

Os endpoints de Gradio podem mudar a qualquer momento. A integração foi publicada no código, mas **não foi validada ponta a ponta com geração real**. O GLB dos provedores de reserva poderá precisar de conversão externa para STL ou 3MF. Nenhuma senha/token é armazenada no projeto.


## Integração direta experimental (dezembro de 2026)

A página `direto.html` utiliza `@gradio/client` para tentar chamar o Space público `tencent/Hunyuan3D-2mv`, enviar fotos frente/costas/esquerda/direita, receber o GLB e solicitar a conversão STL pelo próprio Gradio. Ela está ligada à página inicial.

**Esta integração não foi testada em sessão real:** o endpoint público, o formato das respostas e a disponibilidade de ZeroGPU podem mudar. Pode exigir login/cota, e o navegador pode bloquear downloads externos. Na falha, use `gerador.html` (Space incorporado) ou o gerador original. O projeto **não** inclui credenciais ou uma GPU privada.

O serviço atualmente exporta STL; para 3MF use o fatiador, já que a exportação automática 3MF ainda não está implementada nesta página.


Projeto para enviar de 1 a 4 fotografias e preparar modelos de impressão 3D.

## O que já funciona
- Interface web responsiva com quatro campos de fotos.
- Configuração do maior eixo em milímetros.
- Recebimento e visualização de uma malha STL devolvida por um servidor compatível.
- Download de STL e tentativa de exportação 3MF no navegador.

## O que ainda depende de implantação e testes
A geração real por IA **não está ligada automaticamente**. GitHub Pages hospeda apenas a interface; a opção "Gerar" requer um servidor de GPU rodando `backend/server.py`, que implemente `POST /generate`. A função experimental usa o modelo multivista open source `tencent/Hunyuan3D-2mv`, inspirado no exemplo oficial em:
https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/examples/shape_gen_multiview.py

O exemplo oficial mostra frente, esquerda e costas. A vista direita ainda precisa de compatibilidade confirmada. Resultados de IA são aproximações e **não** substituem medição dimensional de peças mecânicas.

## Publicar a interface pelo GitHub Pages
1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha `main` e `/(root)`, e clique em **Save**.
4. A página deverá aparecer em https://bwrafael01-png.github.io/foto3d/ após o deploy.

## Executar o servidor (requer GPU)
O backend é código experimental, não um deploy gratuito garantido. Ele usa Python, PyTorch, FastAPI e as bibliotecas e pesos do Hunyuan3D-2. A instalação depende de sistema compatível e de uma GPU NVIDIA com memória suficiente. Siga as orientações oficiais:
https://github.com/Tencent-Hunyuan/Hunyuan3D-2

Dependências complementares do adaptador em `backend/requirements-extra.txt`.
A variável de ambiente `ALLOWED_ORIGINS` deve conter a origem autorizada da interface (sem barra final), por exemplo `https://bwrafael01-png.github.io`.

Após instalar o Hunyuan3D-2 no ambiente e suas dependências, inicie:
```bash
uvicorn backend.server:app --host 0.0.0.0 --port 7860
```
Coloque o backend atrás de HTTPS público com CORS configurado. Na interface abra **Configuração do servidor de IA** e informe sua URL.

## Custo
O código é gratuito, mas **GPU na nuvem não é necessariamente gratuita**. ZeroGPU, Spaces e outros provedores possuem elegibilidade, filas e quotas. Não há backend gratuito confirmado/implantado neste projeto. Não informe chaves secretas na página do GitHub Pages.

## Segurança e privacidade
Não envie imagens sensíveis a um backend desconhecido. Um endpoint público sem autenticação pode ser usado por terceiros e gastar recursos. Configure controles de acesso e limites antes de expor o serviço.

## Impressão 3D
Sempre confira a integridade da malha, espessuras, base, suportes e dimensões no fatiador. Use STL caso a exportação 3MF do navegador não funcione.