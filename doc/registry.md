# Registro firmado (issue #13)

`python run_all.py` inicia también el registro en `127.0.0.1:8000`.
`GET /global_config.yaml` entrega el documento completo: versión, vigencia, nodos,
llaves públicas y políticas. Las firmas Ed25519 cubren JSON canónico con separación
de dominio, no el texto YAML. Cambiar una llave o una política invalida las firmas.

`config/trust_roots.json` es el ancla local. Nunca se descarga del registro.
Por cada custodio se requieren dos firmantes distintos del grupo STI + DPO SEJUVE +
DPO custodio; STI + DPO SEJUVE cubren ambas políticas de esta demo. Repetir una firma
no cuenta. El registro no tiene API de escritura.

Cada nodo verifica al iniciar y guarda las actualizaciones válidas en
`data/<nodo>/global_config.cache.yaml`. Si el registro está caído o entrega una
actualización inválida, conserva la versión válida y registra un incidente.
La caché persiste la versión más alta: rechaza retrocesos y dos contenidos distintos
con la misma versión. Al vencer, las consultas fallan con 503. Una actualización
válida puede recuperarla mediante `POST /api/registry/refresh` en la API local.
Este endpoint es para administración de la demo local; el control de roles ya está activo vía `#16` (`admin_nodo` para `/api/registry/refresh` y `dpo`/`supervisor_area` para `/api/audit`, por lo que los `curl` requieren `Authorization: Bearer <token>`).

## Demostración de una firma

Arranca otro registro de prueba en el puerto configurado para el registro (detén el
original antes), con `ARCO_GLOBAL_CONFIG=data/authority/bad_policy_1sig.yaml` (si la máquina
no tiene `data/authority/`, usa `config/bad_policy_1sig.yaml`):

```sh
python -m uvicorn registry.app:app --host 127.0.0.1 --port 8000
```

Luego, desde cada nodo que quieras comprobar:

```sh
curl -X POST http://127.0.0.1:8001/api/registry/refresh
curl http://127.0.0.1:8001/api/audit
```

El refresh devuelve 503 y el incidente `CONFIG_QUORUM` queda en su bitácora. La
configuración válida anterior sigue en uso hasta vencer. El hub recibe metadatos
del incidente, sin llaves ni contenido de solicitudes.

## Llaves de nodo y registro local (#11)

Las llaves privadas de los nodos del documento incluido no están en Git, así que cada máquina
genera las suyas: `python -m data.keys` (lo corre `run_all.py` si faltan) escribe
`data/<nodo>/{ed25519,x25519,mlkem768}.key` y un registro firmado 2-de-3 para esas llaves en
`data/authority/`. Si esa carpeta existe, `common/config.py` y el registro la usan en lugar de
`config/`. Puertos y políticas se copian de `config/global_config.yaml`. Las llaves de los
firmantes se descartan; para renovar, `python -m data.keys --force`.

## Renovar el entorno de demostración

El documento incluido tiene vigencia limitada y contiene solo llaves públicas
sintéticas. No se publican llaves privadas. Para una demo nueva:

```sh
python -m registry.demo --out data/nueva-demo
```

Solicita una contraseña para cifrar los archivos privados `*.key`, que están
ignorados por Git. La provisión inicial de llaves de nodo se incluye para que el
equipo de criptografía pueda integrarlas; esta tarea no sustituye los stubs de
`common/crypto.py` y `common/jws.py`.

Configura `ARCO_GLOBAL_CONFIG=data/nueva-demo/global_config.yaml`,
`ARCO_TRUST_ROOTS=data/nueva-demo/trust_roots.json` y un `ARCO_DATA_DIR` nuevo antes de
arrancar. Distribuir estas anclas es una operación local de confianza; no es una
rotación de producción ni debe hacerse automáticamente desde una descarga.

Para actualizar una autoridad existente, incrementa la versión del payload y
cofirma con sus propias llaves mediante `python -m registry.sign_config --help`.
Una fecha de vencimiento nueva también requiere versión nueva y dos firmas.

La configuración local de listeners sigue en `config/nodes.json`; el transporte
consulta los puertos de pares del documento firmado. Los esquemas wire congelados
no cambian. *(Nota de estado: `common/crypto.py` [#11], `common/jws.py` [#12] y mTLS/PKI [#20] ya están integrados y reales en `main`.)*
