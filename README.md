# Leyra Seguridad

Aplicación local organizada por pantallas y módulos para gestionar los servicios de Leyra Seguridad.

## Inicio

Abrir `dashboard.html` en el navegador o ejecutar la aplicación de escritorio con Electron:

1. Instalar Node.js (versión LTS).
2. Desde esta carpeta, ejecutar `npm install` en CMD o `npm.cmd install` en PowerShell.
3. Iniciar la aplicación con `npm start` en CMD o `npm.cmd start` en PowerShell.

Electron abre `dashboard.html` como ventana nativa. Los datos se guardan en el almacenamiento local de esa instalación de la aplicación.

## Generar instalador de Windows

1. Instalar dependencias con `npm install` o `npm.cmd install`.
2. Ejecutar `npm run build` o `npm.cmd run build`.
3. El instalador NSIS se genera en `installer-build/` como `Leyra Seguridad Setup <versión>.exe`. Permite elegir la carpeta de instalación y crea accesos directos en el escritorio y el menú Inicio.

El icono de la aplicación y del instalador usa `assets/icon.ico`, generado a partir del logo `assets/icon.png`.

## Actualizaciones de la aplicación de escritorio

La app Electron busca actualizaciones al iniciarse y permite descargarlas e instalarlas sin desinstalar ni volver a configurar la app. La primera actualización desde una instalación anterior al actualizador requiere instalar manualmente una vez la versión 1.0.1; las siguientes se aplican desde la aplicación.

Las versiones se publican como releases privados de GitHub. El workflow `.github/workflows/desktop-release.yml` compila el instalador y publica `latest.yml`, el instalador y su archivo blockmap al subir un tag `vX.Y.Z` que coincida con la versión de `package.json`.

Para habilitar las descargas, configurar en Render:

- `UPDATE_GITHUB_REPOSITORY`: repositorio privado en formato `propietario/repositorio`.
- `UPDATE_GITHUB_TOKEN`: token fine-grained con permiso de solo lectura para **Contents** del repositorio.

El token queda únicamente en Render; no se incluye en el instalador. Al publicar una versión, subir el cambio de versión y el tag correspondiente; GitHub Actions compilará y publicará los archivos que el backend entrega al actualizador.

## Pantallas

- `dashboard.html`: inicio y resumen de órdenes.
- `clientes.html`: directorio de clientes.
- `ordenes.html`: órdenes de servicio.
- `presupuestos.html`: cotizador e historial de presupuestos.
- `equipos.html`: equipos y objetos vinculados a clientes.
- `inventario.html`: materiales y stock.

En presupuestos se puede imprimir una propuesta de insumos sin mano de obra o una factura final que incluye la mano de obra como un solo total. El cálculo interno de la mano de obra usa horas y valor por hora. Los precios del inventario pueden cargarse en USD o ARS; el cotizador convierte los precios en dólares a pesos usando únicamente la cotización de venta oficial del Banco Nación obtenida de Dólar API. El valor actual también aparece en el panel lateral, encima de «Sincronización», y se guarda localmente como respaldo sin conexión. El presupuesto se muestra siempre en pesos y guarda los importes convertidos al momento de guardarlo. Se pueden configurar el nombre comercial, frase, contactos, logo, color y estilo del documento desde «Marca y estética del presupuesto»; la identidad visual queda guardada localmente. También se pueden agregar servicios ofrecidos desde el selector del cotizador; quedan guardados en el navegador para futuros presupuestos. Las categorías de inventario se pueden ampliar desde el formulario para agregar materiales. Las órdenes no requieren asignar un técnico.

Cada orden puede guardar el total acordado y un historial de abonos con fecha y nota. El saldo pendiente se calcula y muestra en la lista y en el detalle de la orden; los abonos no pueden superar el saldo restante. Las órdenes generadas desde un presupuesto toman automáticamente el total final, incluida la mano de obra.

## Recursos compartidos

- `js/core.js`: datos compartidos, almacenamiento local, navegación y utilidades.
- `js/dashboard.js`, `js/clients.js`, `js/orders.js`, `js/quotes.js`, `js/objects.js`, `js/inventory.js`: lógica de cada módulo.
- `css/app.css`: estilos compartidos y plantilla de impresión.

Los registros continúan guardándose en el almacenamiento local del navegador.

## Sincronización entre dispositivos

La aplicación puede sincronizar clientes, órdenes, inventario, equipos, presupuestos y marca mediante un backend protegido y una base PostgreSQL persistente. Socket.IO transmite los cambios a las otras sesiones conectadas. El backend también publica la interfaz web: una vez desplegado, se puede abrir su URL HTTPS desde una computadora o un celular. Los datos se mantienen también en el almacenamiento local; si la red se interrumpe, la aplicación conserva una cola de cambios pendientes para reintentar el envío.

La base usa intencionalmente una sola tabla, `app_state`, con una fila JSONB por sección (`clients`, `orders`, `inventory`, `inventoryCategories`, `objects`, `quotes`, `quoteServices` y `quoteBranding`). Los archivos JavaScript son la lógica de la aplicación, no datos ni tablas SQL. Al conectarse a una tabla vacía, el primer dispositivo envía el estado actual en memoria (incluidos los datos iniciales); un bootstrap sin datos se rechaza para no dar una falsa impresión de inicialización.

### Preparar PostgreSQL en Supabase

1. Crear un proyecto de Supabase y conservar el usuario y la contraseña de la base de datos.
2. Copiar la cadena de conexión PostgreSQL (preferentemente la del pooler de Supabase) y añadir `?sslmode=require` si no lo incluye.
3. La primera conexión del backend crea la tabla `app_state`; la cuenta de base de datos debe tener permiso para crearla y modificarla.

### Desplegar el backend en Render

1. Subir el proyecto a un repositorio privado de GitHub.
2. En Render, crear un **Blueprint** y conectar ese repositorio; Render leerá `render.yaml` y configurará `npm ci` y `npm run server`.
3. Configurar como secretos `DATABASE_URL` (cadena de Supabase) y `APP_PASSWORD` (contraseña compartida de al menos 12 caracteres). Render genera `JWT_SECRET` automáticamente.
4. Esperar que el servicio quede **Live** y copiar su URL HTTPS.

El workflow de GitHub Actions `Keep Supabase active` consulta diariamente `/api/health` en Render; ese endpoint ejecuta `SELECT 1` contra PostgreSQL y mantiene actividad en la base. También se puede ejecutar manualmente desde **Actions**. No requiere secretos adicionales. Esto reduce el riesgo de pausa por inactividad, pero no puede garantizar disponibilidad si se deshabilitan las Actions, el backend no responde o la plataforma cambia sus límites; para disponibilidad continua, usar un plan de Supabase sin pausa automática.

Para probar el backend localmente, copiar `.env.example` a `.env`, completar las variables y ejecutar `npm run server`. La cadena de Supabase debe exigir TLS (`sslmode=require`). No subir `.env` al repositorio.

### Conectar cada dispositivo

1. Abrir la aplicación de escritorio y elegir **Sincronización** en el panel lateral. En una computadora o celular, abrir la URL HTTPS de Render.
2. Escribir la URL HTTPS de Render (se completa automáticamente al abrir la versión web) y la contraseña compartida configurada en `APP_PASSWORD`.
3. El primer dispositivo que conecta una base vacía copia allí sus datos locales. Los siguientes dispositivos descargan la información de la nube y sincronizan sus cambios.

La aplicación guarda cada cambio primero en el almacenamiento local de ese navegador o instalación de escritorio; no hace falta tener internet ni iniciar sesión para seguir trabajando. También conserva una cola local de cambios pendientes. Al recuperar la conexión, intenta actualizar los datos desde el servidor y enviar los cambios pendientes automáticamente para que se compartan con los demás dispositivos. Si todavía no se configuró la conexión en ese dispositivo, hay que iniciar sesión una vez para activar la sincronización. Los tokens vencen a las 12 horas y se debe volver a iniciar sesión. Render Free puede suspender el backend cuando no se usa; PostgreSQL de Supabase conserva los datos y la aplicación intenta reconectarse al volver a estar disponible.

El endpoint de login limita intentos, el resto de la API y Socket.IO requieren un token temporal, y solo se aceptan las claves de datos definidas por la aplicación. La contraseña y la cadena de base de datos se configuran únicamente como secretos del servidor; no deben incluirse en archivos del frontend.

### Cuentas y perfil personalizado

El servidor usa `DATABASE_URL` para conectarse a PostgreSQL y crea al iniciar la tabla `usuarios` si todavía no existe. La tabla conserva el nombre visible, subtítulo, tema y `layout_config` de cada cuenta; el usuario de la base debe poder crear la tabla y los índices. `POST /api/auth/login` valida `username` y `password`; `POST /api/auth/register` permite crear una cuenta con nombre visible, usuario y contraseña de al menos 12 caracteres. Los nombres de usuario tienen índice único y los identificadores se generan automáticamente. `GET /api/auth/me` devuelve el perfil. El frontend guarda el token de sesión, nunca la contraseña. Los tokens de usuario no tienen acceso a la sincronización compartida ni a su canal de Socket.IO.

El enlace «Olvidé mi contraseña» indica que se debe contactar a administración; no existe un restablecimiento automático por correo.

Antes de habilitar el login, ejecutar una vez `npm run migrate:user-passwords` desde un entorno confiable con `DATABASE_URL` apuntando a Supabase. La migración convierte los valores existentes a hashes scrypt, renombra `password` a `password_hash` y elimina la columna con texto plano dentro de una transacción. Hacé una copia de seguridad antes de ejecutarla; el hash no vuelve segura una contraseña débil como la de prueba del SQL.

El perfil cargado está disponible como `window.AAAccount`, incluyendo `layout_config`; la aplicación todavía no implementa el dibujo del lienzo/sticker ni endpoints aislados por usuario para trabajos e inventario. La sincronización existente con `APP_PASSWORD` sigue usando un estado global compartido y debe tratarse como una función separada.
