# Guía de StlJam

[English](guide.md) · [Español](guide.es.md) · [Português (Brasil)](guide.pt-BR.md) · [Français](guide.fr.md) · [Deutsch](guide.de.md) · [简体中文](guide.zh-Hans.md)

Revisá piezas y conjuntos en tu navegador. Cada comentario guarda la versión y la vista para que el agente sepa dónde modificar el CAD.

## Instalación y primera revisión

Instalá [Node.js](https://nodejs.org/) 24 o posterior. Probá el reductor sin conectar un agente.

```sh
npx -y @satang2/stljam@latest demo
```

Abrí el enlace de la terminal. En **Ayuda** → **Idioma** podés cambiar el idioma. Se guarda en el navegador y se respetan los nombres y comentarios originales. Usá **Cargar modelos** para abrir STL, 3MF o GLB con recursos integrados.

1. Seleccioná Housing y elegí **Aislar selección**. Hacé clic en el fondo para deseleccionar.
2. Mové el plano de **Corte**. Con **Medir**, tocá dos superficies. Verificá las medidas exactas en CAD porque la distancia se calcula sobre la malla.
3. Usá **Punto** o arrastrá con **Región**. Escribí «Engrosá esta pared hacia afuera sin mover la cara interior». Pulsá Enter o **Agregar comentario**.
4. Revisá la lista, editá o eliminá notas y pulsá **Enviar revisión**. Para generar la segunda versión de la demo ejecutá el siguiente comando.

```sh
npx -y @satang2/stljam@latest demo --next
```

Con **Comparar** se sincronizan las cámaras, el corte y las piezas comunes. La pared pasa de 2 a 2,8 mm. Seleccioná el comentario en v1 para recuperar la vista y la captura.

Para ejecutar la 0.1.11 desde GitHub, usá este comando. Agregá `--next` al final para generar v2.

```sh
npx -y https://github.com/satang/stljam/releases/download/v0.1.11/satang2-stljam-0.1.11.tgz demo
```

## Piezas y anotaciones

Fijá piezas o grupos con la chincheta. Arrastrá el asa o usá ↑ y ↓ para ordenarlos. Ajustá el separador con ← y →. El punto ámbar identifica cambios. Podés aislarlos, volver a la vista anterior y deshacer cambios de visibilidad.

Al comentar las piezas visibles, la lista queda fija. El ojo de cada comentario controla sus marcas. El ojo junto a **Comentarios** permite **Ocultar todas las marcas** o **Mostrar todas las marcas**. Al cambiar de versión se descartan los identificadores obsoletos y tiene prioridad la vista guardada de destino.

Con **Pintar** arrastrá sobre las superficies. En **Dibujar**, el lápiz usa el plano de corte o un plano de frente a la cámara que pasa por el primer punto. Las flechas entre dos superficies unen puntos 3D. Podés guardar cuatro vistas por comentario. Arrastrá con el botón derecho para girar, sumá Shift para desplazar y usá la rueda para acercar. El relleno de un corte es virtual. Medí sobre las caras reales para identificar la geometría CAD.

## Conectar un agente

Elegí el comando de tu agente, reemplazá la ruta por la carpeta absoluta del proyecto y abrí una sesión nueva. En Windows podés usar `C:\CAD\Gearbox`.

**Codex**

```sh
codex mcp add stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

**Claude Code**

```sh
claude mcp add --transport stdio stljam -- npx -y @satang2/stljam@latest mcp --workspace "/absolute/path/to/cad-workspace"
```

Pedile al agente que abra el conjunto, comparta el enlace y espere tus comentarios. Si aparece **El agente está atento**, recibe el envío directamente. Si ya no espera, usá **Copiar mensaje** y pegalo en el chat.

**Corregir envío** abre una copia. **Enviar corrección** reemplaza la ronda y **Descartar corrección** conserva la original. Si eliminás todos los comentarios podés retirar el envío. **Agregar más comentarios** abre otra ronda independiente para la misma versión.

## Publicar un conjunto

Guardá este ejemplo como `manifest.json` junto a los dos STL. Exportá un archivo por instancia y conservá los identificadores entre versiones. Las rutas son relativas al manifiesto. Usá `group` para agrupar piezas y `source` para ubicar el original editable.

```json
{
  "parts": [
    { "id": "housing", "label": "Housing", "file": "housing.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body", "group": ["Gearbox", "Enclosure"] },
    { "id": "lid", "label": "Lid", "file": "lid.stl", "units": "mm", "upAxis": "Z", "source": "gearbox.FCStd#Body001", "group": ["Gearbox", "Enclosure"] }
  ]
}
```

Publicá v1, consultá los comentarios y ejecutá el último comando recién después de modificar el CAD y volver a exportar.

```sh
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --title "Gearbox" --request gearbox-v1
npx -y @satang2/stljam@latest feedback gearbox
npx -y @satang2/stljam@latest publish gearbox manifest.json --workspace "/absolute/path/to/cad-workspace" --base 1 --request gearbox-v2 --note "Thickened the left wall outward."
```

El servidor escucha en `127.0.0.1`. Usá el mismo puerto y carpeta de datos en el visor y el agente. Las capturas y versiones se guardan en `~/.stljam`. Reiniciá el servidor al actualizar. En **Ayuda**, **Copiar datos del sistema** copia los datos para informar errores. Revisalos antes de compartirlos.
