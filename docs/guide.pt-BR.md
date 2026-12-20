# Guia do StlJam

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

Revise peças e conjuntos no navegador. Cada comentário guarda a versão e a vista para mostrar ao agente onde alterar o CAD.

## Instalação e primeira revisão

Instale o [Node.js](https://nodejs.org/) 24 ou superior. Teste o redutor sem conectar um agente.

```sh
npx -y @satang2/stljam@latest demo
```

Abra o link do terminal. Em **Ajuda** → **Idioma**, escolha o idioma. O navegador salva a opção e os nomes e comentários permanecem no idioma original. Use **Carregar modelos** para abrir STL, 3MF ou GLB com recursos incorporados.

1. Selecione Housing e use **Isolar seleção**. Clique no fundo para desfazer a seleção.
2. Mova o plano de **Corte**. Com **Medir**, clique em duas superfícies. A distância usa a malha, então confira as medidas exatas no CAD.
3. Use **Ponto** ou arraste com **Região**. Escreva “Engrosse esta parede para fora sem mover a face interna”. Pressione Enter ou **Adicionar comentário**.
4. Confira a lista, edite ou exclua notas e use **Enviar revisão**. Gere a segunda versão do exemplo com o comando abaixo.

```sh
npx -y @satang2/stljam@latest demo --next
```

**Comparar** sincroniza câmeras, corte e peças em comum. A parede passa de 2 para 2,8 mm. Abra o comentário na v1 para recuperar a vista e a captura.

Para executar a versão 0.1.11 diretamente do GitHub, use o comando abaixo. Acrescente `--next` no final para gerar a v2.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## Peças e anotações

Fixe peças ou grupos com o alfinete. Arraste a alça ou use ↑ e ↓ para ordenar. Ajuste a divisória com ← e →. O ponto âmbar indica mudanças. Isole as peças alteradas, restaure a vista anterior ou desfaça mudanças de visibilidade.

Ao comentar as peças visíveis, a lista fica fixa. O olho de cada comentário controla suas marcas. O olho ao lado de **Comentários** permite **Ocultar todas as marcas** ou **Mostrar todas as marcas**. Ao trocar de versão, IDs antigos sem correspondência são descartados e a vista salva no destino tem prioridade.

Use **Pintar** para marcar superfícies arrastando o cursor. Em **Desenhar**, o lápis usa o plano de corte ou um plano de frente para a câmera que passa pelo primeiro ponto. As setas entre superfícies ligam pontos 3D. Guarde até quatro vistas por comentário. Arraste com o botão direito para girar, use Shift junto para deslocar e a roda para ampliar. O preenchimento do corte é virtual. Meça nas faces reais para identificar a geometria CAD.

## Conectar um agente

Escolha o comando do agente, substitua o caminho pela pasta absoluta do projeto e inicie outra sessão. No Windows, use por exemplo `C:\CAD\Gearbox`.

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

Peça ao agente para abrir o conjunto, compartilhar o link e aguardar comentários. Se aparecer **O agente está aguardando**, ele recebe o envio diretamente. Caso contrário, use **Copiar mensagem** e cole no chat.

**Corrigir envio** abre uma cópia. **Enviar correção** substitui a rodada e **Descartar correção** mantém a original. Remova todos os comentários para poder retirar o envio. **Adicionar mais comentários** cria uma rodada independente para a mesma versão.

## Publicar um conjunto

Salve o exemplo como `manifest.json` junto aos dois STL. Exporte um arquivo por instância e mantenha os IDs entre versões. Os caminhos são relativos ao manifesto. Use `group` para agrupar peças e `source` para localizar o original editável.

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

Publique a v1, consulte os comentários e execute o último comando somente depois de alterar o CAD e exportar novamente.

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

O servidor escuta em `127.0.0.1`. Use a mesma porta e pasta de dados no visualizador e no agente. Capturas e versões ficam em `~/.stljam`. Reinicie o servidor após atualizar. Em **Ajuda**, use **Copiar dados do sistema** para relatar erros. Revise os dados antes de compartilhá-los.
