# Control4

Controle las luces de su controlador Control4 desde Gladys, en la red local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Control4** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e indique:

- **Dirección del controlador**: la dirección IP local de su controlador Control4 (se recomienda una dirección fija).
- **Correo** y **contraseña de Control4**: su cuenta Control4. La nube de Control4 se contacta una sola vez para obtener un token de acceso a su controlador; después las luces se leen y controlan directamente en su red local.
- **Intervalo de actualización**: frecuencia de lectura del controlador (30 s por defecto).

El botón **Probar la conexión** comprueba los ajustes.

## Uso

Abra la pestaña Descubrimiento: cada luz del controlador aparece como un dispositivo (encendido/apagado, más brillo en los reguladores). Añádalos a sus paneles y escenas. Los cambios hechos desde un teclado de pared o la app de Control4 se detectan en la siguiente actualización.

## Escenas y paneles

- **Disparadores**: _Luz encendida o apagada_ (filtro por luz y estado) y _Conexión del controlador modificada_ (en línea/sin conexión).
- **Acciones**: _Ajustar una luz_ (brillo 0-100, 0 la apaga) y _Actualizar las luces_.
- **Widget**: _Luces Control4_ muestra la conexión, el número de luces encendidas, mosaicos en vivo y un botón para apagarlo todo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-control4/issues).
