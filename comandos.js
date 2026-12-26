const BASE = String.raw`
#Ejecutar: sistema
cmd|Abre el símbolo del sistema (Ctrl+Shift+Enter: como administrador)
powershell|Abre PowerShell
taskmgr|Administrador de tareas
msconfig|Configuración de arranque
msinfo32|Información del sistema
dxdiag|Diagnóstico de DirectX, video y sonido
winver|Versión de Windows
regedit|Editor del registro (cuidado)
services.msc|Servicios
devmgmt.msc|Administrador de dispositivos
diskmgmt.msc|Administración de discos
compmgmt.msc|Administración de equipos
eventvwr.msc|Visor de eventos
taskschd.msc|Programador de tareas
gpedit.msc|Directivas de grupo (ediciones Pro)
secpol.msc|Directiva de seguridad local (ediciones Pro)
lusrmgr.msc|Usuarios y grupos locales (ediciones Pro)
perfmon|Monitor de rendimiento
resmon|Monitor de recursos
mdsched|Diagnóstico de memoria RAM
#Ejecutar: panel de control
control|Panel de control
appwiz.cpl|Desinstalar programas
ncpa.cpl|Conexiones de red
firewall.cpl|Firewall de Windows
sysdm.cpl|Propiedades del sistema
powercfg.cpl|Opciones de energía
mmsys.cpl|Sonido
desk.cpl|Configuración de pantalla
main.cpl|Mouse
inetcpl.cpl|Opciones de Internet
timedate.cpl|Fecha y hora
intl.cpl|Región e idioma
control printers|Impresoras
control userpasswords2|Cuentas de usuario
optionalfeatures|Características de Windows
ms-settings:|Configuración de Windows
ms-settings:windowsupdate|Windows Update
#Ejecutar: herramientas y carpetas
notepad|Bloc de notas
calc|Calculadora
mspaint|Paint
snippingtool|Recortes
osk|Teclado en pantalla
magnify|Lupa
mstsc|Escritorio remoto
charmap|Mapa de caracteres
cleanmgr|Liberador de espacio
dfrgui|Desfragmentar y optimizar unidades
%temp%|Archivos temporales del usuario
temp|Temporales de Windows
prefetch|Carpeta Prefetch
%appdata%|Datos de programas
%localappdata%|Datos locales de programas
shell:startup|Programas que inician con tu usuario
shell:common startup|Programas que inician para todos
shell:downloads|Descargas
.|Carpeta de tu usuario
\\NOMBRE-PC|Abrir un equipo de la red
#CMD: archivos
dir|Listar archivos y carpetas
cd carpeta|Entrar a una carpeta
cd ..|Subir un nivel
mkdir nombre|Crear carpeta
rmdir /s /q carpeta|⚠ Borra la carpeta y todo su contenido
copy origen destino|Copiar archivos
xcopy origen destino /e /i|Copiar carpetas con subcarpetas
robocopy origen destino /e|Copia avanzada y robusta
move origen destino|Mover archivos
ren viejo nuevo|Renombrar
del archivo|⚠ Borrar archivo
type archivo.txt|Ver el contenido de un texto
findstr "texto" archivo|Buscar texto en un archivo
tree /f|Árbol de carpetas y archivos
attrib -h -s -r /s /d|Quitar oculto, sistema y solo lectura (úsalo dentro de tu USB)
where programa|Ubicación de un programa
#CMD: red
ipconfig|Ver la IP
ipconfig /all|Detalle de red y dirección MAC
ipconfig /flushdns|Limpiar caché DNS
ipconfig /release|Soltar la IP
ipconfig /renew|Pedir una IP nueva
ping google.com -t|Probar conexión (Ctrl+C detiene)
tracert google.com|Ver la ruta hasta un sitio
pathping google.com|Ruta y pérdida de paquetes
nslookup google.com|Consultar DNS
netstat -ano|Conexiones y puertos abiertos
arp -a|Equipos vistos en la red
getmac|Direcciones MAC
hostname|Nombre del equipo
netsh wlan show profiles|Redes Wi-Fi guardadas
netsh wlan show profile name="RED" key=clear|Ver la clave de tu red Wi-Fi guardada
netsh winsock reset|Reparar la red (admin, reiniciar)
netsh int ip reset|Restablecer TCP/IP (admin, reiniciar)
net use Z: \\PC\carpeta|Conectar unidad de red
net share|Carpetas compartidas
#CMD: sistema y reparación
sfc /scannow|Reparar archivos de Windows (admin)
DISM /Online /Cleanup-Image /RestoreHealth|Reparar la imagen de Windows (admin)
chkdsk C: /f /r|Revisar y reparar disco (admin, puede tardar)
systeminfo|Información completa del equipo
ver|Versión de Windows
powershell -c "(Get-CimInstance Win32_BIOS).SerialNumber"|Número de serie del equipo
driverquery|Lista de controladores
gpupdate /force|Actualizar directivas
powercfg /batteryreport|Reporte de batería
powercfg -h off|Desactivar hibernación (admin)
slmgr /xpr|Estado de activación de Windows
winget upgrade --all|Actualizar programas
shutdown /s /t 0|Apagar ahora
shutdown /r /t 0|Reiniciar ahora
shutdown /s /t 3600|Apagar en 1 hora
shutdown /a|Cancelar el apagado programado
shutdown /r /fw /t 0|Reiniciar hacia la BIOS/UEFI (admin)
cls|Limpiar la pantalla
help|Lista de comandos
comando /?|Ayuda de un comando
#CMD: discos, usuarios y procesos
diskpart|Gestor de particiones (admin)
list disk|Dentro de diskpart: ver discos
format X: /fs:ntfs /q|⚠ Formatea la unidad X y borra sus datos
vol|Nombre y serie del volumen
whoami|Usuario actual
net user|Lista de usuarios
net user nombre *|Cambiar la clave de un usuario (admin)
net user nombre * /add|Crear usuario (admin)
net localgroup administradores|Ver administradores
tasklist|Procesos activos
taskkill /im programa.exe /f|Cerrar un programa a la fuerza
sc query|Estado de los servicios
net start servicio|Iniciar un servicio
net stop servicio|Detener un servicio
`;
