# FlapSense Card

Lovelace card for [FlapSense](https://github.com/Djivouille) — an ESP32 cat-flap
tracker. The card reproduces the FlapSense web dashboard inside Home Assistant:

- Cat presence (**inside / outside / unknown**) with the last passage
- Live **flap angle** gauge
- **Stats**: today's entries/exits, total passages, peak hour
- **History** of the last passages

🇫🇷 [Version française](#français)

## Installation (HACS)

1. Open **HACS → ⋮ → Custom repositories**.
2. Add `https://github.com/Djivouille/FlapSense_Carte-lovelace` as type **Lovelace**.
3. Install **FlapSense Card** and reload the frontend (clear browser cache if needed).
4. Add the card to a dashboard: **Add card → search "FlapSense"**.

## Two ways to feed the card

### 1. Via Home Assistant entities (recommended)

Enable **MQTT with Home Assistant auto-discovery** in FlapSense settings
(*Réglages → Broker MQTT & intégration Home Assistant*), add the **MQTT**
integration in HA, then point the card at the entities created under the
FlapSense device:

With the entities auto-created by FlapSense MQTT discovery (device
**MPU6050 Smart Flap**) — check the exact `entity_id`s under
*Settings → Devices & services → MQTT → MPU6050 Smart Flap*:

```yaml
type: custom:flapsense-card
cat_name: Krokmou
lang: fr
entities:
  last_event: sensor.flapsense_last_passage    # state: ENTRY / EXIT
  total: sensor.flapsense_passage_count        # state: 69
  event: event.flapsense_passage               # live passage events → history
  presence: sensor.krokmou_presence                    # optional: dedans / dehors / inconnu
  angle: sensor.flapsense_angle                        # optional, if exposed
  today_in: sensor.flapsense_today_in                  # optional
  today_out: sensor.flapsense_today_out                # optional
  peak_hour: sensor.flapsense_peak_hour                # optional
  history: sensor.flapsense_history                    # optional, attribute `passages: [{ts, dir}]`
```

- `last_event` (ENTRY/EXIT) drives the **presence** (inside/outside) and the last
  passage line.
- `event` feeds the **history** like a logbook: on load the card queries the HA
  logbook (`logbook/get_events`, last 30 days) for that event entity, and also
  subscribes to the event bus so new passages appear instantly (newest first).
- `total` shows the passage counter.
- If `presence` is not set, it is derived from `last_event`.
- Angle, per-day counts, peak hour and the full persistent history are only
  available in **host mode** (below) — the MQTT discovery exposes the last
  passage, the counter and the event stream.

### 2. Direct polling of the ESP32 (no MQTT needed)

```yaml
type: custom:flapsense-card
cat_name: Krokmou
lang: fr
host: http://flapsense.local   # or http://192.168.0.138
password: mon-mot-de-passe     # optional, only if the dashboard is password-protected
refresh_interval: 5            # seconds
```

The card polls `/api/status` (JSON) and `/api/passages` (binary log) exactly
like the built-in web UI and computes today's counts, peak hour and history
locally. Note: direct polling from the browser requires the ESP32 to accept
cross-origin requests (no password, or a token the browser can use).

## Options

| Option | Default | Description |
|---|---|---|
| `cat_name` | `Cat` | Cat name used in phrases ("Krokmou est sorti…") |
| `lang` | `fr` | `fr` or `en` |
| `host` | — | Base URL of the FlapSense device (direct polling mode) |
| `password` | — | Dashboard password, if set |
| `refresh_interval` | `5` | Poll interval in seconds (host mode) |
| `entities` | `{}` | Entity map (entity mode); supports `last_event`, `total`, `event` (live history), `presence`, `angle`, `today_in`, `today_out`, `avg_day`, `total_in`, `total_out`, `peak_hour`, `history` |

The card shows the 4 KPI blocks from the FlapSense **Stats** page: *Today*
(entries · exits), *Average/day* (over 30 days), *Peak hour* (with passage
count) and *Total passages* (entries · exits). In host mode they are computed
from the passage log; in entity mode they come from the optional entities
above.
| `show_angle` | `true` | Show the flap angle gauge (inside the collapsible **Paramètres** section, opened with the ⚙ gear button) |
| `settings_open` | `false` | Open the Paramètres section by default |
| `show_stats` | `true` | Show the stats chips |
| `show_history` | `true` | Show the passage history |
| `history_length` | `8` | Max number of history rows |
| `history_collapsed` | `3` | Rows shown by default; a « … » row expands the rest |
| `show_presence` | `true` | Show the « Dedans / dehors » chart (presence derived from passages, per day, 7j/30j toggle; flags two same-direction passages in a row as an unknown period) |
| `presence_range` | `7` | Default chart range: `7` or `30` days |
| `show_link` | `true` | Show a button opening the FlapSense web UI |
| `link_url` | `host` or `http://flapsense.local/` | URL opened by the button |
| `link_name` | `<cat_name> (FlapSense)` | Button label |
| `show_daystats` | `true` | Show the **Statistiques** section: one 24h horizontal bar per day, colored by presence (inside/outside/unknown) |
| `daystats_range` | `7` | Default chart range: `7` or `30` days (toggle in the section header) |
| `daystats_open` | `false` | Statistiques section expanded by default (`false` = collapsed, click the header to expand) |
| `full_log` | `false` | Also fetch the passage log **directly from the ESP32** (`/api/passages`) using `host`/`link_url`. Disabled by default: in entity mode all data comes from Home Assistant only (event entity, recorder history, logbook, live event bus) |

Chart ranges: `7j` / `30j` / `1an` (365 days) toggles.

## Français

Carte Lovelace pour FlapSense (ESP32) : présence du chat (dedans/dehors),
angle de la chatière en direct, statistiques du jour et historique des passages.

Installation via HACS (dépôt personnalisé de type **Lovelace**), puis deux modes :
entités Home Assistant (MQTT auto-découverte FlapSense, recommandé) ou
interrogation directe de l'ESP32 via `host: http://flapsense.local`.
Voir la section *Options* ci-dessus pour la configuration YAML complète.

## Capteur d'angle recommandé (historique long des inclinaisons)

L'historique d'inclinaisons affiché dans la rubrique ⚙ Paramètres est limité à la
session du navigateur. Pour une **traçabilité longue durée**, crée un capteur HA
dédié : l'enregistreur (recorder) gardera alors tout l'historique, exploitable
via la carte *History graph* ou les automatisations.

Si FlapSense publie l'angle en MQTT, préfère un capteur MQTT ; sinon capteur
REST (le tableau de bord doit être accessible sans mot de passe, ou via un
jeton) :

```yaml
rest:
  - resource: "http://flapsense.local/api/status"   # ou http://<IP_ESP32>/api/status
    scan_interval: 5
    sensor:
      - name: "FlapSense angle"
        unique_id: flapsense_angle
        value_template: "{{ value_json.angle }}"
        unit_of_measurement: "°"
        device_class: angle
        state_class: measurement
```

Puis dans la carte :

```yaml
entities:
  angle: sensor.flapsense_angle
```

La jauge et l'historique de session de la rubrique Paramètres utiliseront ce
capteur, et son historique long sera disponible dans HA (History graph,
statistiques, logbook).

## Roadmap

- [x] Présence du chat (dedans/dehors/inconnu) + dernier passage
- [x] Jauge d'angle de la trappe (rubrique ⚙ Paramètres, repliable)
- [x] Historique d'inclinaisons en session (sparkline + min/max) + capteur HA recommandé pour l'historique long
- [x] 4 blocs KPI façon page Stats (aujourd'hui, moyenne/jour 30j, heure de pointe, total)
- [x] Graphique « Dedans / dehors » (7j/30j)
- [x] Rubrique Statistiques : 1 barre 24h/jour colorée présence/absence (7j/30j)
- [x] Historique des passages via logbook HA (`event.flapsense_passage`) + événements live
- [x] Bouton-lien vers le site local FlapSense
- [x] Logo patte (icon.png/svg) + workflow de release automatique sur tag `v*`
- [ ] Seuils de faux positifs visibles dans ⚙ Paramètres (amplitudes intérieur/extérieur du firmware, corrélés au sparkline d'angles)
- [ ] Courbe d'angle longue durée dans la carte (historique HA de `sensor.flapsense_angle` via REST `/api/history/period`)
- [ ] Éditeur visuel de la carte (UI editor) dans le picker Lovelace
- [ ] Soumission au registre HACS par défaut (`hacs/default`) + social preview `icon.png`
- [ ] Captures d'écran du dashboard avec la carte dans le README (fiche marketplace)
- [ ] Vidéo / GIF de démo
- [ ] Graphique « heure de pointe » 24h (heatmap) comme la page Stats
- [ ] Traductions complètes (hors fr/en) + thèmes personnalisables

## Branding / marketplace icon

The repository ships a paw-print logo: [`icon.svg`](icon.svg) and
[`icon.png`](icon.png) (512×512, paw on Home Assistant blue).

![FlapSense Card logo](icon.png)

To make it appear as the card's image in the HACS marketplace, set it as the
repository's **social preview image**: *Repo Settings → General → Social
preview → Edit → upload `icon.png`*. HACS displays that image for the
repository entry.

## License

MIT
