# PROjects · organizador de proyectos

Organizador de los proyectos de YOUNIVERSES Lab, yiouyi y diosdepiloto: ramas, grupos y una ficha por proyecto con pestañas (Resumen, Idea, Tareas, Diario y Docs).

👉 **https://youniverseslab.github.io/projects/**

De momento es de uso privado: hay que entrar con una clave de GitHub. Cuando esté pulido saldrá una **versión pública** (ver «Hacia la versión pública»).

> **¿Buscas el contexto de trabajo del Lab (`CONTEXTO.md`) o la lista de proyectos?** Están en el repositorio privado **`youniverseslab/projects-datos`**. Hasta el 20/12/2026 ese repositorio se llamaba `youniverseslab/projects`; este nombre ahora es el de la app.

## Dónde están las cosas

| Qué | Dónde |
|---|---|
| La app (este repositorio, público) | `index.html` + `img/`. GitHub Pages la publica desde la raíz de `main` en `/projects/` |
| Los datos (privado) | `proyectos.json` en `youniverseslab/projects-datos`. La app lo lee y lo guarda con la API de GitHub |
| Estilos | Usa `/estilos.css` de la web principal del Lab (repositorio `youniverseslab.github.io`), como el editor y el convertidor |
| Copia de seguridad | `/copia` de la web principal trae `proyectos.json` si en el navegador hay clave de PROjects (la clave nunca se copia) |

Separado de la web principal el 20/12/2026 (antes era `projects.html` dentro de ella).

## Cómo se entra

Clave de GitHub de acceso detallado (*fine-grained*): propietario `youniverseslab`, solo el repositorio `projects-datos`, permiso **Contents: Read and write**. Se guarda solo en este navegador (`yv-projects-token`). Si la clave antigua estaba limitada al repositorio por su nombre, sigue valiendo: GitHub guarda el repositorio por su número, no por el nombre.

## La ficha de cada proyecto

Se abre para leer; «Editar» abre todos los campos.

- **Alto fijo:** la ventana no cambia de tamaño al cambiar de pestaña; lo que no cabe se baja con la barra lateral. En el móvil ocupa la pantalla entera. (Regla del Lab para cualquier ventana con pestañas.)
- **Resumen:** siguiente paso, rama y grupo, dónde está, enlaces y redes, las tareas que vienen después y lo último del diario.
- **Idea:** qué es, qué problema resuelve, para quién, qué la diferencia y competencia. **Valoración** de 1 a 5 en necesidad, hueco, encaje con los valores y viabilidad en el Lab (total sobre 20).
- **Tareas:** casillas. La primera pendiente pasa a ser el **siguiente paso** (si no hay tareas, el siguiente paso es un texto libre).
- **Diario:** entradas con fecha, la más reciente arriba. El campo antiguo `notas` se ve arriba del diario y se edita ahí.
- **Docs:** enlaces o rutas del repositorio de datos (`ideas/…`, `historial/…`), que se abren en GitHub.
- Tareas, entradas del diario y documentos se añaden y se marcan sin entrar en «Editar». «Cancelar» deshace solo lo cambiado desde que se pulsó «Editar».
- En la lista: tareas hechas y nota en cada tarjeta, búsqueda en todo el contenido y agrupación «Por valoración».

## Lista, «en curso» y guardado

- **Tarjetas / Lista:** botón arriba. La lista es compacta (una fila por proyecto: prioridad, nombre, estado, siguiente paso, tareas, nota y «Abrir»); se recuerda en cada navegador (`yv-projects-modo`).
- **En curso:** «Marcar «en curso»» en el resumen de la ficha pone `en_curso` con el dispositivo (PC o móvil) y la fecha; los chats lo ponen como `chat: <tema>`. Sale en la tarjeta, la lista, la ficha y el filtro «En curso» del lateral.
- **Guardar une cambios:** si la lista cambió en GitHub desde que se abrió (un chat u otro dispositivo), la app trae la versión nueva y vuelve a aplicar solo lo cambiado aquí, ficha a ficha (también grupos, ramas y el orden). Solo pregunta si la misma ficha cambió en los dos sitios: Aceptar guarda la tuya; Cancelar se queda con la de GitHub.
- **Al volver a la pestaña** se trae sola la versión nueva si aquí no hay nada sin guardar; si lo hay, avisa y se une al guardar.

Al guardar, la app solo cambia las fichas tocadas y conserva cualquier campo que no conozca.

## Formato de los datos (campos nuevos, todos opcionales)

```json
{
  "idea": { "que": "", "problema": "", "publico": "", "diferencia": "", "competencia": "" },
  "valoracion": { "necesidad": 1, "hueco": 1, "encaje": 1, "viable": 1 },
  "tareas": [{ "texto": "…", "hecha": false }],
  "diario": [{ "fecha": "AAAA-MM-DD", "texto": "…" }],
  "docs": [{ "nombre": "…", "enlace": "https://… o ideas/archivo.txt" }],
  "en_curso": { "quien": "PC | móvil | chat: <tema>", "desde": "AAAA-MM-DD" }
}
```

El resto del formato está en el README de `projects-datos`.

## Comprobaciones

`node scripts/comprobar.mjs` revisa la sintaxis de los scripts y que existan los archivos locales. GitHub lo ejecuta solo en cada subida.

## Hacia la versión pública (pendiente)

1. Datos en el dispositivo de cada persona (IndexedDB), con **exportar e importar** JSON; GitHub como sincronización opcional (la de ahora).
2. Estilos propios o el kit común `/kit/` en lugar de `/estilos.css` entero.
3. Inglés, ayuda de primera vez y textos revisados.
4. Funcionar sin conexión (service worker con caché propia `projects-…`).
5. Ojo: todas las apps de `youniverseslab.github.io` comparten el almacenamiento del navegador; una clave de GitHub guardada ahí la podría leer cualquier app de esa dirección. Con dominio propio o datos solo locales deja de importar.

## Para otro chat que retome PROjects

Lee el `CONTEXTO.md` de `youniverseslab/projects-datos`. Las ventanas no cambian de tamaño al cambiar de pestaña. Antes de subir, `node scripts/comprobar.mjs`; enseña capturas antes de subir.
