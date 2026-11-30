<!-- d: admin -->
# 1 · Administration (31 %)

## Conectarse: el objeto GIS

Todo empieza por `GIS`, que representa la conexión a ArcGIS Online o a un portal de ArcGIS Enterprise.

```python
from arcgis.gis import GIS

gis = GIS()                                    # anónimo a ArcGIS Online: solo contenido público
gis = GIS("home")                              # dentro de ArcGIS Notebooks: usuario con sesión iniciada
gis = GIS("pro")                               # reutiliza la sesión de ArcGIS Pro (Pro instalado)
gis = GIS("https://www.arcgis.com", "user", "pwd")               # usuario integrado
gis = GIS("https://portal.org/portal", "user", "pwd", profile="xunta")  # guarda credenciales
gis = GIS(profile="xunta")                     # siguientes veces, sin contraseña en el código
gis = GIS("https://portal.org/portal", client_id="abc123")       # OAuth 2.0 (SAML/SSO)
gis = GIS("https://portal.org/portal", api_key="AAPK...")        # clave de API
gis = GIS("https://portal.org/portal", cert_file="c.pem", key_file="k.pem")  # PKI
gis = GIS("https://dev.portal/portal", "u", "p", verify_cert=False)  # certificado autofirmado
```

| Esquema | Cuándo usarlo |
|---|---|
| Integrado (usuario/contraseña) | Cuentas de ArcGIS; scripts sencillos |
| `profile` | Evitar contraseñas en el código: se guardan cifradas con *keyring* |
| `"home"` | Solo dentro de ArcGIS Notebooks |
| `"pro"` | Equipo con ArcGIS Pro instalado y con sesión iniciada |
| OAuth (`client_id`) | Inicios de sesión SAML/empresariales; abre el navegador |
| IWA | Portal con autenticación integrada de Windows: usa el usuario del dominio |
| PKI | Certificado cliente: `cert_file` + `key_file`, o un `.pfx` con su contraseña |
| API key | Aplicaciones y servicios con privilegios acotados, sin usuario interactivo |

**Lo que hay que saber de la conexión:**

- `gis.users.me` es el objeto `User` autenticado. Tiene `privileges`, `role` y `storageUsage`, entre otros.
- `gis.properties` es el recurso *portals/self*: la configuración de la organización.
- `gis.admin` devuelve un **AGOLAdminManager** en Online y un **PortalAdminManager** en Enterprise.

## Configuración de la organización

`gis.properties` funciona como un diccionario que también admite acceso por atributo.

| Clave | Qué indica |
|---|---|
| `isPortal` | `True` en ArcGIS Enterprise y `False` en Online |
| `name`, `urlKey`, `id` | Nombre, subdominio e id de la organización |
| `helperServices` | Servicios de utilidad: `geocode`, `geometry`, `printTask`, `route`, `elevation`, `analysis`... |
| `defaultBasemap`, `defaultExtent` | Mapa base y extensión por defecto |
| `units`, `region`, `culture` | Unidades, región e idioma |
| `canSharePublic`, `canSearchPublic` | Si se puede compartir y buscar contenido público |
| `access` | Si la organización es pública o privada |
| `allSSL` | Si se exige HTTPS |

Para **cambiar** propiedades de la organización:

```python
gis.update_properties({"description": "Portal GIS de la Xunta"})
```

Asignar sobre `gis.properties` solo cambia la copia local, no la organización.

### Gestores de administración (`gis.admin`)

| Gestor | Para qué | Dónde |
|---|---|---|
| `gis.admin.credits` | Créditos: `credits`, `enable()`, `allocate(user, n)`, `deallocate(user)` | Solo Online |
| `gis.admin.license` | Licencias de apps: `get("ArcGIS Pro").assign(username, entitlements)` | Ambos |
| `gis.admin.ux` | Nombre, resumen, logotipo, página de inicio y contenido destacado | Ambos |
| `gis.admin.metadata` | Activar o desactivar la edición de metadatos | Ambos |
| `gis.admin.category_schema` | Categorías de contenido de la organización | Ambos |
| `gis.admin.history()` | Historial de actividad de la organización | Online |
| `gis.admin.servers` | Servidores federados y sus servicios | Enterprise |
| `gis.admin.logs`, `system`, `machines`, `federation` | Administración del portal | Enterprise |

```python
# Online: presupuesto de créditos
cm = gis.admin.credits
print(cm.credits)            # créditos disponibles
cm.enable()                  # activar el presupuesto de créditos
cm.allocate("jdoe", 500)     # máximo de 500 créditos para jdoe

# Licencia de ArcGIS Pro
lic = gis.admin.license.get("ArcGIS Pro")
lic.assign(username="jdoe", entitlements="desktopAdvN")   # Basic/Std/Adv: desktopBasicN/desktopStdN/desktopAdvN

# Enterprise: detener un servicio de un servidor federado
server = gis.admin.servers.list()[0]
svc = server.services.list(folder="Roads")[0]
svc.stop()
```

## Usuarios: tipos de usuario y roles

**Tipo de usuario** (licencia) y **rol** (privilegios) son cosas distintas:

- El **tipo de usuario** marca el techo de capacidades. Por ejemplo, Viewer no puede crear contenido; Creator sí puede publicar.
- El **rol** concede privilegios concretos dentro de ese techo. Los predefinidos son `org_admin`, `org_publisher`, `org_user` y Viewer; también puede haber roles personalizados.
- Un rol incompatible con el tipo de usuario (por ejemplo, Publisher con Viewer) no se puede asignar.

Ids de tipo de usuario que conviene conocer (salen en `gis.users.license_types`): `viewerUT`, `creatorUT`, `GISProfessionalBasicUT`, `GISProfessionalStdUT`, `GISProfessionalAdvUT`...

```python
# Crear (requiere privilegios de administrador)
u = gis.users.create(username="jdoe", password="P4ss!", firstname="Jane", lastname="Doe",
                     email="jdoe@org.com", role="org_publisher", user_type="creatorUT")
# Cuenta del almacén de identidades (AD/LDAP/SAML) en Enterprise:
gis.users.create(username="jdoe", ..., provider="enterprise", idp_username="DOMAIN\\jdoe")

# Buscar y obtener
gis.users.search(query="username:j*", max_users=1000)   # max_users=100 por defecto
u = gis.users.get("jdoe")

# Modificar
u.update_role(role="org_user")                 # cambiar el rol
u.update_license_type(user_type="viewerUT")    # cambiar el tipo de usuario
u.update(description="Técnico SIG")             # datos del perfil
u.reset(new_password="N3w!")                   # restablecer la contraseña (cuentas integradas)
u.disable(); u.enable()                        # suspender o reactivar sin borrar
u.reassign_to("gis_admin")                     # transferir TODOS sus elementos y grupos
u.delete(reassign_to="gis_admin")              # transferir y borrar la cuenta
```

- Si hay **valores predeterminados para nuevos miembros** (`gis.users.user_settings`), `role` y `user_type` son opcionales.
- Un usuario que posee elementos o grupos **no se puede borrar** sin `reassign_to`. Los elementos acaban en carpetas `<usuario>_<carpeta>`, y los de la raíz en `<usuario>_root`.
- `lastLogin` y `created` están en **milisegundos** desde 1970. Si el usuario nunca ha entrado, `lastLogin` vale `-1`.
- Para calcular el almacenamiento usado: `storageUsage / storageQuota`.
- `u.items(folder="Roads")` devuelve los elementos de una carpeta (sin argumentos, los de la raíz). `u.groups` devuelve sus grupos y `u.privileges` sus privilegios.

### Roles personalizados

```python
priv = ["portal:user:createGroup", "portal:publisher:publishFeatures"]
role = gis.users.roles.create(name="Field Publisher", description="...", privileges=priv)
for r in gis.users.roles.all():
    print(r.name, r.role_id)       # el role_id se usa en create()/update_role()
```

Los privilegios siguen el patrón `<prefijo>:<rol>:<privilegio>`, por ejemplo `portal:user:createGroup` o `portal:publisher:publishFeatures`.

Para comprobar si el usuario puede publicar: `"portal:publisher:publishFeatures" in gis.users.me.privileges`.

## Grupos

```python
g = gis.groups.create(title="Brigadas", tags="campo, incendios",
                      access="org",               # "private" | "org" | "public"
                      is_invitation_only=True,    # nadie puede solicitar unirse
                      users_update_items=False)   # True = grupo de actualización compartida

res = g.add_users(["ana", "luis"])   # devuelve {"notAdded": [...]}
g.remove_users(["luis"])
g.get_members()          # {"owner": ..., "admins": [...], "users": [...]}
g.content()              # elementos compartidos con el grupo
g.update(snippet="...")
g.reassign_to("nuevo_propietario")
g.delete()
gis.groups.search(query="title:Agua AND owner:jdoe")
gis.groups.get("<id_grupo>")
```

| Opción | Efecto |
|---|---|
| `access` | Quién ve el grupo: solo sus miembros, la organización o todo el mundo |
| `is_invitation_only` | Desactiva las solicitudes de unión |
| `is_view_only` | Solo el propietario y los administradores del grupo pueden compartir en él |
| `users_update_items` | **Actualización compartida**: los miembros editan los elementos del grupo |
| `leaving_disallowed` | Los miembros no pueden abandonar el grupo |
| `hidden_members` | La lista de miembros queda oculta |

## Elementos: búsqueda, uso compartido y ciclo de vida

### Búsqueda

```python
gis.content.search(query="owner:jdoe AND tags:carreteras", item_type="Feature Layer",
                   max_items=100)        # ¡max_items=10 por defecto!
gis.content.search(query="title:USA*", outside_org=True)   # incluye Living Atlas y contenido público
r = gis.content.advanced_search(query="owner:jdoe", max_items=-1)   # dict con "results"
n = gis.content.advanced_search(query="owner:jdoe", return_count=True)  # solo el total
item = gis.content.get("<item_id>")
```

- Sintaxis de consulta: `campo:valor` con `AND`/`OR` y comodines (`*`, `?`). Campos habituales: `title`, `owner`, `tags`, `type`, `id`, `access`, `typekeywords`.
- Al buscar, `item_type="Feature Layer"` funciona, pero el `item.type` de una capa alojada es `"Feature Service"`.

### Uso compartido (2.3+ / 2.4)

`item.share()` está **obsoleto**. Ahora se usa el `SharingManager`:

```python
from arcgis.gis._impl._content_manager import SharingLevel   # PRIVATE | ORG | EVERYONE (import usado por Esri Support)
item.sharing.sharing_level = SharingLevel.ORG
item.sharing.groups.add(group=grp)
item.sharing.groups.remove(group=grp)
item.sharing.groups.list()
```

`item.access` es de solo lectura y muestra el nivel más alto: `private`, `shared` (solo grupos), `org` o `public`.

### Ciclo de vida y protección

```python
item.protect(enable=True)          # protección contra borrado
item.content_status = "authoritative"   # o "deprecated" (autorizado: solo admins)
item.reassign_to(target_owner="maria", target_folder="Archivo")   # cambiar propietario (admin)
item.delete(dry_run=True)          # ¿se puede borrar? No borra nada
item.delete()                      # con papelera activa (Online), va a la papelera
item.delete(permanent=True)        # borrado definitivo
gis.content.delete_items(items=lista)
```
