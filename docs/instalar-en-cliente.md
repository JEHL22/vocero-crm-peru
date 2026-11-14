# Instalar Vocero en el servidor de un cliente

Procedimiento para dejar el CRM funcionando para un negocio real: del servidor
vacío al agente contestando por WhatsApp. Una instalación = un negocio.

> **Los comandos de este documento son para el servidor (Linux, bash)**, no
> para tu PowerShell. Se conecta por SSH: `ssh usuario@IP-DEL-SERVIDOR`.

## Por qué un servidor y no la PC del cliente

Meta envía cada mensaje de WhatsApp a una dirección **https pública**, a toda
hora. Una PC de oficina se apaga, cambia de IP y no tiene dominio, así que los
mensajes se perderían. La instalación va en un **VPS** (un servidor pequeño en
internet, 2 GB de RAM bastan) con un dominio apuntando a él.

## El mapa completo

```mermaid
flowchart TD
    A([Cliente dice que sí]) --> B[Antes: reunir lo que hace falta]
    B --> C[Preparar el servidor<br/>Docker, Node, dominio]
    C --> D[Bajar el código y crear el .env]
    D --> E[Levantar la app<br/>docker compose up -d --build]
    E --> F{¿/api/health responde?}
    F -- No --> G[Revisar logs] --> E
    F -- Sí --> H[El dueño se registra]
    H --> I[Conectar WhatsApp<br/>y la llave de IA]
    I --> J[Cargar el negocio:<br/>conocimiento, horarios, marca]
    J --> K[Correr el Laboratorio]
    K --> L{¿Sin rojos?}
    L -- No --> J
    L -- Sí --> M[Recordatorios y equipo]
    M --> N[Encender el agente]
    N --> O([Entregar y respaldar])
```

## 0. Antes de ir con el cliente

Reúne esto; sin alguna de estas piezas te quedas esperando en mitad de la
instalación.

| Qué | Quién lo pone | Nota |
|---|---|---|
| Un VPS con Ubuntu y Docker | Tú (o el cliente) | 2 GB de RAM. Pide la IP y acceso SSH |
| Un dominio o subdominio | El cliente | Ej. `crm.consultorio-lima.pe` |
| Un número de WhatsApp para el agente | El cliente | **No** puede estar en uso en la app de WhatsApp normal, salvo que se migre a la Cloud API |
| Cuenta de Meta Business | El cliente | La verificación de Meta puede tardar días: **pídela desde la primera conversación** |
| Llave de un proveedor de IA | Tú o el cliente | OpenRouter u otro compatible con OpenAI |
| Sus datos: servicios, precios, horarios, preguntas frecuentes | El cliente | Es lo que hace que el agente sirva |
| Acceso de lectura al repo del fork | Tú | El repo es privado: ver el paso 2 |

## 1. Preparar el servidor

Conéctate por SSH y corre:

```bash
# Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER     # para usar docker sin sudo; cierra y vuelve a abrir la sesión SSH

# Node 22 y pnpm (solo para generar el .env y validarlo)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git
sudo corepack enable

# Firewall: solo SSH y web
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
```

**Dominio:** en el panel de DNS del cliente, crea un registro **A** del
subdominio hacia la IP del servidor, y espera a que resuelva:

```bash
nslookup crm.consultorio-lima.pe     # debe mostrar la IP del servidor
```

## 2. Bajar el código

El repo es privado, así que el servidor necesita una llave de solo lectura.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/vocero_deploy -N ""
cat ~/.ssh/vocero_deploy.pub
```

Copia esa línea en GitHub: **repo → Settings → Deploy keys → Add deploy key**
(sin marcar «Allow write access»). Luego:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/vocero_deploy' \
  git clone git@github.com:JEHL22/vocero-crm-peru.git vocero
cd vocero
git config core.sshCommand 'ssh -i ~/.ssh/vocero_deploy'   # para futuros git pull
```

> Lleva siempre la rama `peru/base`, que es la única del repo.

## 3. Crear y revisar el .env

```bash
pnpm install
pnpm init-env --domain crm.consultorio-lima.pe
```

Crea el `.env` con todos los secretos ya generados (nunca pisa uno existente).
**Respáldalo en un lugar seguro**: si pierdes `ENCRYPTION_KEY`, el token de
WhatsApp guardado deja de poder leerse.

Edita el `.env` (`nano .env`) y agrega:

```bash
AGENDA=on                     # activa Citas, horarios y recordatorios
META_APP_SECRET=...           # App Secret de la app de Meta (obligatorio en producción)
```

`META_APP_SECRET` sale de developers.facebook.com → tu app → Configuración →
Básica. Sin él, el webhook rechaza todos los mensajes: es una protección del
fork, no un error.

Valida antes de arrancar:

```bash
pnpm doctor
```

Debe terminar con `0 ✗`. Cada ✗ trae el comando que lo arregla.

## 4. Levantar la app

```bash
docker compose up -d --build
```

**Siempre con `--build`**: la imagen del fork no existe en ningún registro.
La primera vez tarda varios minutos. Caddy pide el certificado https solo.

```bash
curl -s https://crm.consultorio-lima.pe/api/health
# {"ok":true,"version":"1.5.0","features":{"agenda":true,...}}
```

Si no responde: `docker compose logs app --tail 50` (la app) y
`docker compose logs caddy --tail 50` (el certificado: casi siempre es que el
DNS todavía no apunta al servidor).

## 5. Lo que se hace dentro de la app

Entra a `https://crm.consultorio-lima.pe`.

1. **Registro del dueño.** Quien se registra primero crea la organización y es
   el **propietario**; después el registro público se cierra. Que el **dueño del
   negocio** lo haga con su correo y su contraseña, delante de ti: no uses una
   cuenta tuya.
2. **Ajustes → IA.** Elige proveedor y modelo, pega la llave, **Probar
   conexión**, guarda.
3. **Ajustes → WhatsApp.** Pega el WABA ID, el Phone Number ID y el token
   permanente → **Probar conexión** → guardar. La app registra el webhook en
   Meta por ti. Cómo obtener esos datos: [`README-original.md`](README-original.md)
   → «Modo directo».
4. **Ajustes → Marca.** Nombre del negocio, moneda **PEN** y color. El nombre
   que pongas es el que ve el cliente, y con un nombre distinto de «Vocero» deja
   de dibujarse el logo de Vocero.
5. **Agente.** Nombre, tono, instrucciones, reglas de escalamiento y
   **conocimiento** (servicios, precios, horarios, ubicación, formas de pago,
   preguntas frecuentes). Esto es lo que más pesa en la calidad: ve de a poco y
   usa los datos reales del cliente. **No cargues el demo.**
6. **Ajustes → Agenda.** Horarios de atención, duración de cada cita y zona
   `America/Lima`.
7. **Laboratorio → Correr evaluación.** Clientes simulados prueban al agente.
   Corrige el conocimiento donde marque **rojo** (suele ser algo que el agente
   no sabía) y vuelve a correrlo hasta que no queden rojos.
8. **Recordatorios de cita.**
   - **Ajustes → Plantillas:** crea la plantilla de recordatorio (categoría
     Utilidad, idioma `es_PE`, con `{{1}}` nombre, `{{2}}` día y hora, `{{3}}`
     negocio). **Meta tiene que aprobarla**: puede tardar de minutos a horas.
   - **Ajustes → Agenda → Recordatorios:** elige la plantilla aprobada y las
     horas (24 h y/o 2 h antes).
9. **Ajustes → Equipo.** El dueño crea las cuentas de su recepcionista o
   asistentes (correo y contraseña). Ellas atienden la Bandeja pero **no pueden
   cambiar la configuración**.
10. **Guía de inicio → Encender.** Hasta aquí el agente no le contesta a nadie.
    Prueba escribiendo desde tu propio celular al número del negocio antes de
    entregar.

## 6. Entrega

Con el cliente delante, comprueba:

- [ ] Un mensaje a su WhatsApp aparece en la Bandeja y el agente contesta.
- [ ] Una cita pedida por WhatsApp aparece en **Citas**.
- [ ] El Laboratorio no tiene rojos.
- [ ] Sus empleados entran con su propia cuenta.
- [ ] El dueño sabe pasar a atención humana (apagar la IA en una conversación).

Y déjale por escrito: la dirección, cómo contactarte y que **las contraseñas
las guarda él**.

## Después de entregar

**Respaldos.** El servicio `backup` guarda cada día un volcado en
`~/vocero/backups` (los últimos 14 días), pero en el **mismo servidor**: si el
servidor se pierde, se pierde todo. Copia la carpeta fuera, por ejemplo desde tu
PC:

```powershell
scp -r usuario@IP-DEL-SERVIDOR:~/vocero/backups C:\respaldos\cliente-lima
```

**Actualizar** (tus cambios del fork):

```bash
cd ~/vocero && git pull && docker compose up -d --build
```

Las migraciones corren solas al arrancar. Antes de actualizar un cliente real,
prueba el cambio en tu PC.

**Si el dueño olvida su contraseña.** La app no tiene «olvidé mi contraseña» ni
una pantalla para cambiarla (no usa correo). Se hace desde el servidor:

```bash
NEW_PASSWORD='la-contraseña-nueva' node scripts/reset-password.mjs correo@del-dueno.pe
```

El script no toca la base de datos: imprime una instrucción SQL. Pégala en la
base con:

```bash
docker compose exec postgres psql -U postgres -d vocero
```

**Ver qué pasa** (el agente no contesta, un mensaje no llega…):

```bash
docker compose logs app --tail 100 -f      # Ctrl + C para salir
docker compose ps                          # estado de cada servicio
```

El agente se pausa solo si el proveedor de IA rechaza la llave (401) o se queda
sin saldo (402); un aviso lo dice en toda la app y en Ajustes → IA.

## Lo que todavía no está resuelto

- **Notas de voz:** el agente ignora los audios. Avísale al cliente.
- **Cobros por Yape o Plin:** el agente los menciona pero no cobra; el pago se
  hace fuera de la app.
- **Cambiar correo, nombre o contraseña desde la app:** no existe esa pantalla.
- **Conexión del número de cada cliente:** es manual (Modo directo). El flujo
  automático de Meta (Tech Provider / Embedded Signup) no está hecho.
- **Páginas legales** (privacidad, términos, eliminación de datos): Meta las
  pide para producción y no están construidas.
