(() => {
  const CARD_TAG = "flapsense-card";

  const LANGS = {
    fr: {
      inside: "Dedans",
      outside: "Dehors",
      unknown: "Inconnu",
      cameIn: "est rentré",
      wentOut: "est sorti",
      today: "Aujourd’hui",
      total: "Total",
      avgDay: "Moyenne / jour",
      over30d: "Sur 30 jours",
      totalPassages: "Total passages",
      peak: "Heure de pointe",
      history: "Historique",
      entries: "entrées",
      exits: "sorties",
      passages: "passages",
      passage1: "passage",
      now: "à l’instant",
      ago: "il y a",
      at: "à",
      todayAt: "aujourd’hui à",
      angle: "Angle de la trappe",
      offline: "FlapSense injoignable",
      noData: "Aucune donnée",
      presenceTitle: "Dedans / dehors",
      presenceSub: "Déduit des passages, une ligne par jour",
      noPassage: "Aucune donnée de passage enregistrée",
      sameDirNote: "Deux passages de suite dans le même sens : le chat est passé par ailleurs, la période est inconnue.",
      d7: "7j",
      d30: "30j",
      d365: "1an",
      statsTitle: "Statistiques",
      statsSub: "Temps de présence du chat sur 24h",
      chartTitle: "Temps de présence du chat sur 24h",
      settingsTitle: "Paramètres",
      tipToday: "Passages de la chatière aujourd'hui (entrées · sorties)",
      kpiTime: "Temps aujourd’hui",
      tipTime: "Répartition du temps passé dedans / dehors / inconnu aujourd’hui",
      tipAvg: "Moyenne de passages par jour sur les 30 derniers jours",
      tipPeak: "Tranche horaire avec le plus de passages",
      tipTotal: "Nombre total de passages enregistrés (entrées · sorties)",
      tipPresence: "Présence du chat déduite des passages — une barre par jour (24h) : orange = dehors, vert = dedans, gris = inconnu",
      tipStats: "Temps de présence du chat par jour (24h)",
      tipHistory: "Derniers passages enregistrés, du plus récent au plus ancien",
      tipAngle: "Inclinaison actuelle de la trappe mesurée par le capteur (MPU6050)",
      angleCurve: "Courbe d'angle (7 derniers jours)",
      avgEntry: "angle moyen entrée",
      avgExit: "angle moyen sortie",
      angleHist: "Historique des inclinaisons (session)",
      minLbl: "min",
      maxLbl: "max",
      min: "min",
      h: "h",
    },
    en: {
      inside: "Inside",
      outside: "Outside",
      unknown: "Unknown",
      cameIn: "came in",
      wentOut: "went out",
      today: "Today",
      total: "Total",
      avgDay: "Avg / day",
      over30d: "Over 30 days",
      totalPassages: "Total passages",
      peak: "Peak hour",
      history: "History",
      entries: "entries",
      exits: "exits",
      passages: "passages",
      passage1: "passage",
      now: "just now",
      ago: "",
      at: "at",
      todayAt: "today at",
      angle: "Flap angle",
      offline: "FlapSense unreachable",
      noData: "No data",
      presenceTitle: "Inside / outside",
      presenceSub: "Derived from passages, one line per day",
      noPassage: "No passage data recorded",
      sameDirNote: "Two passages in a row in the same direction: the cat went elsewhere, the period is unknown.",
      d7: "7d",
      d30: "30d",
      d365: "1y",
      statsTitle: "Statistics",
      statsSub: "Cat presence time over 24h",
      chartTitle: "Cat presence time over 24h",
      settingsTitle: "Settings",
      tipToday: "Flap passages today (entries · exits)",
      kpiTime: "Time today",
      tipTime: "Breakdown of time spent inside / outside / unknown today",
      tipAvg: "Average passages per day over the last 30 days",
      tipPeak: "Hour slot with the most passages",
      tipTotal: "Total recorded passages (entries · exits)",
      tipPresence: "Cat presence derived from passages — one bar per day (24h): orange = outside, green = inside, grey = unknown",
      tipStats: "Cat presence time per day (24h)",
      tipHistory: "Latest recorded passages, newest first",
      tipAngle: "Current flap inclination measured by the sensor (MPU6050)",
      angleCurve: "Angle curve (last 7 days)",
      avgEntry: "avg entry angle",
      avgExit: "avg exit angle",
      angleHist: "Tilt history (session)",
      minLbl: "min",
      maxLbl: "max",
      min: "min",
      h: "h",
    },
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  class FlapSenseCard extends HTMLElement {
    static getStubConfig() {
      return {
        type: `custom:${CARD_TAG}`,
        cat_name: "Krokmou",
        lang: "fr",
        show_history: true,
        show_angle: true,
        show_stats: true,
        show_presence: true,
        entities: {
          last_event: "sensor.flapsense_last_passage",
          total: "sensor.flapsense_passage_count",
          event: "event.flapsense_passage",
        },
      };
    }

    getCardSize() {
      return this._config && this._config.show_history ? 5 : 3;
    }

    setConfig(config) {
      if (!config || typeof config !== "object") {
        throw new Error("Invalid configuration");
      }
      const e = config.entities || {};
      if (!config.host && !e.presence && !e.last_event && !e.angle && !e.event) {
        throw new Error(
          "FlapSense Card: set 'host' or at least one entity (entities.presence / entities.last_event / entities.angle / entities.event)"
        );
      }
      this._config = Object.assign(
        {
          cat_name: "Cat",
          lang: "fr",
          host: null,
          password: null,
          show_history: true,
          history_length: 8,
          history_collapsed: 3,
          show_angle: true,
          show_stats: true,
          show_presence: true,
          presence_range: 7,
          show_daystats: true,
          daystats_range: 7,
          daystats_open: false,
          full_log: false,
          show_link: true,
          link_url: null,
          link_name: null,
          settings_open: false,
          refresh_interval: 5,
          entities: {},
        },
        config
      );
      if (!this._config.link_url) {
        this._config.link_url = this._config.host || "http://flapsense.local/";
      }
      if (!this._config.link_name) {
        this._config.link_name = `${this._config.cat_name} (FlapSense)`;
      }
      const r365 = (v) => (v === 30 || v === 365 ? v : 7);
      this._rangeDays = r365(this._config.presence_range);
      this._statsRange = r365(this._config.daystats_range);
      this._statsOpen = !!this._config.daystats_open;
      this._settingsOpen = !!this._config.settings_open;
      this._lang = LANGS[this._config.lang] || LANGS.fr;
      this._lastSignature = "";
      this._eventLog = [];
      if (this.isConnected) this._startPolling();
    }

    set hass(h) {
      this._hass = h;
      if (this._config && this._config.entities && this._config.entities.event) {
        this._subscribeEvent(this._config.entities.event);
        this._fetchEventHistory(this._config.entities.event);
        this._fetchEventRest(this._config.entities.event);
      }
      if (this._config && this._config.entities && this._config.entities.last_event) {
        this._fetchSensorHistory(this._config.entities.last_event);
      }
      if (this._config && !this._config.host && this._config.full_log !== false) {
        this._fetchFullLog();
      }
      if (this._config && this._config.entities && this._config.entities.angle) {
        this._fetchAngleHistory(this._config.entities.angle);
      }
      if (this._config && !this._config.host) this._update();
    }

    async _fetchAngleHistory(entityId) {
      if (this._angleHistFetched || !this._hass || !this._hass.callApi) return;
      this._angleHistFetched = true;
      try {
        const end = new Date();
        const start = new Date(end.getTime() - 7 * 86400 * 1000);
        const rest = await this._hass.callApi(
          "GET",
          "history/period?filter_entity_id=" + encodeURIComponent(entityId) +
          "&start_time=" + encodeURIComponent(start.toISOString()) +
          "&end_time=" + encodeURIComponent(end.toISOString()) +
          "&minimal_response=true&no_attributes=true"
        );
        const list = Array.isArray(rest) ? (Array.isArray(rest[0]) ? rest[0] : rest) : (rest && rest[entityId]) || [];
        const pts = [];
        for (const s of list) {
          const t = s.last_changed || s.last_updated;
          const v = parseFloat(s.state);
          if (t && isFinite(v)) pts.push({ ts: Math.floor(new Date(t).getTime() / 1000), angle: v });
        }
        this._angleHistory = pts.sort((a, b) => a.ts - b.ts).slice(-2000);
        console.info("[flapsense-card] angle history", entityId, "->", this._angleHistory.length, "points");
        this._lastSignature = "";
        if (!this._config.host) this._update();
      } catch (e) {
        console.info("[flapsense-card] angle history failed:", e.message || e);
        this._angleHistFetched = false;
      }
    }

    _angleChartSvg(points) {
      if (!points || points.length < 2) return "";
      const W = 300;
      const H = 70;
      const vals = points.map((p) => p.angle);
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const span = max - min || 1;
      const pts = points.map((p, i) => {
        const x = (i / (points.length - 1)) * W;
        const y = H - 4 - ((p.angle - min) / span) * (H - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      const zeroY = H - 4 - ((0 - min) / span) * (H - 8);
      return `<svg viewBox="0 0 ${W} ${H}" class="sparkline" preserveAspectRatio="none">
        <line x1="0" y1="${zeroY.toFixed(1)}" x2="${W}" y2="${zeroY.toFixed(1)}" stroke="var(--divider-color,#555)" stroke-dasharray="3 3"/>
        <polyline points="${pts.join(" ")}" fill="none" stroke="var(--primary-color,#4fc3f7)" stroke-width="1.4"/>
      </svg>
      <div class="spark-stats">${min.toFixed(1)}° … ${max.toFixed(1)}°</div>`;
    }

    _avgAngles(records) {
      let inSum = 0, inN = 0, outSum = 0, outN = 0;
      for (const r of records || []) {
        if (r.angle == null || !isFinite(r.angle)) continue;
        if (r.dir === "in") { inSum += r.angle; inN++; } else { outSum += r.angle; outN++; }
      }
      return {
        in: inN ? inSum / inN : null,
        out: outN ? outSum / outN : null,
      };
    }

    async _fetchFullLog() {
      if (this._fullLogFetched) return;
      const base = this._config.host || this._config.link_url;
      if (!base) return;
      this._fullLogFetched = true;
      try {
        const res = await this._api("/api/passages");
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        const view = new DataView(buf);
        const recs = [];
        for (let i = 0; i + 5 <= view.byteLength; i += 5) {
          recs.push({ ts: view.getUint32(i, true), dir: view.getUint8(i + 4) === 1 ? "in" : "out" });
        }
        console.info("[flapsense-card] full log /api/passages ->", recs.length, "records");
        this._mergeEventRecords(recs);
      } catch (e) {
        console.info("[flapsense-card] full log failed:", e.message || e);
        this._fullLogFetched = false;
      }
    }

    async _fetchSensorHistory(entityId) {
      if (this._sensorHistFetched || !this._hass || !this._hass.callWS) return;
      this._sensorHistFetched = true;
      try {
        const end = new Date();
        const start = new Date(end.getTime() - 365 * 86400 * 1000);
        let list = [];
        try {
          const res = await this._hass.callWS({
            type: "history/period",
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            entity_ids: [entityId],
          });
          if (Array.isArray(res)) list = Array.isArray(res[0]) ? res[0] : res;
          else if (res && typeof res === "object") list = res[entityId] || Object.values(res)[0] || [];
        } catch (e1) {
          try {
            const rest = await this._hass.callApi(
              "GET",
              "history/period?filter_entity_id=" + encodeURIComponent(entityId) +
              "&start_time=" + encodeURIComponent(start.toISOString()) +
              "&end_time=" + encodeURIComponent(end.toISOString())
            );
            if (Array.isArray(rest)) list = Array.isArray(rest[0]) ? rest[0] : rest;
            else if (rest && typeof rest === "object") list = rest[entityId] || Object.values(rest)[0] || [];
            console.info("[flapsense-card] history via REST api, entries:", list.length);
          } catch (e2) {
            console.info("[flapsense-card] history/period failed:", (e1.message || e1), "| REST:", (e2.message || e2));
          }
        }
        const recs = [];
        for (const s of list) {
          const when = s.last_changed || s.last_updated || s.when;
          if (!when) continue;
          const ts = Math.floor(new Date(when).getTime() / 1000);
          const raw = String(s.state || "").toUpperCase();
          const dir = raw.includes("EXIT") ? "out" : raw.includes("ENTRY") ? "in" : null;
          if (dir && ts && !isNaN(ts)) recs.push({ ts, dir });
        }
        console.info("[flapsense-card] history/period", entityId, "->", recs.length, "records");
        this._mergeEventRecords(recs);
      } catch (e) {
        console.info("[flapsense-card] history/period failed:", e.message || e);
        this._sensorHistFetched = false;
      }
    }

    _parseEventEntries(list) {
      const recs = [];
      for (const e of list || []) {
        const when = e.when || e.time || e.ts;
        if (!when) continue;
        const ts = typeof when === "number" ? when : Math.floor(new Date(when).getTime() / 1000);
        if (!ts || isNaN(ts)) continue;
        const pick = (o) => (o && typeof o === "object" ? String(o.event || o.dir || o.event_type || "") : String(o || ""));
        let raw = (
          pick(e.event_data) || pick(e.data) || pick(e.attributes) || String(e.event_type || "") || pick(e.state)
        ).toUpperCase();
        if (raw.startsWith("{")) {
          try {
            const j = JSON.parse(raw);
            raw = String(j.event || j.dir || "").toUpperCase();
          } catch (err) {}
        }
        const dir = raw.includes("EXIT") ? "out" : raw.includes("ENTRY") ? "in" : null;
        if (!dir) continue;
        const ang = Number(
          (e.event_data && e.event_data.angle) || (e.data && e.data.angle) ||
          (e.attributes && (e.attributes.angle !== undefined ? e.attributes.angle : e.attributes.event_angle)) ||
          e.angle
        );
        recs.push({ ts, dir, angle: isFinite(ang) ? ang : null });
      }
      return recs;
    }

    _mergeEventRecords(recs) {
      if (!recs.length) return;
      console.info("[flapsense-card] +" + recs.length + " passage records, total:", (this._eventLog || []).length + recs.length);
      const known = new Set((this._eventLog || []).map((r) => `${r.ts}:${r.dir}`));
      this._eventLog = recs.filter((r) => !known.has(`${r.ts}:${r.dir}`)).concat(this._eventLog || []);
      this._eventLog.sort((a, b) => b.ts - a.ts);
      this._eventLog = this._eventLog.slice(0, 200);
      this._lastSignature = "";
      if (this._config && !this._config.host) this._update();
    }

    async _fetchEventRest(entityId) {
      if (this._eventRestFetched || !this._hass || !this._hass.callApi) return;
      this._eventRestFetched = true;
      try {
        const res = await this._hass.callApi("GET", "events/" + encodeURIComponent(entityId));
        const list = Array.isArray(res) ? res : (res && res.events) || [];
        const recs = [];
        for (const e of list) {
          const when = e.time_fired || e.time || e.when;
          if (!when) continue;
          const ts = Math.floor(new Date(when).getTime() / 1000);
          const d = e.data || e.event_data || {};
          const raw = String(d.event || d.dir || "").toUpperCase();
          const dir = raw.includes("EXIT") ? "out" : raw.includes("ENTRY") ? "in" : null;
          if (dir && ts && !isNaN(ts)) recs.push({ ts, dir });
        }
        console.info("[flapsense-card] REST events/" + entityId + " ->", recs.length, "records");
        this._mergeEventRecords(recs);
      } catch (e) {
        console.info("[flapsense-card] REST events failed:", e.message || e);
        this._eventRestFetched = false;
      }
    }

    async _fetchEventHistory(entityId) {
      if (this._historyFetched || !this._hass || !this._hass.callWS) return;
      this._fetchAttempts = (this._fetchAttempts || 0) + 1;
      if (this._fetchAttempts > 3) return;
      const end = new Date();
      const start = new Date(end.getTime() - 365 * 86400 * 1000);
      let got = 0;
      const logbookQueries = [
        { type: "logbook/get_events", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: [entityId] },
        { type: "logbook/get_events", start_time: new Date(end.getTime() - 365 * 86400 * 1000).toISOString(), end_time: end.toISOString() },
      ];
      for (const q of logbookQueries) {
        try {
          const res = await this._hass.callWS(q);
          let list = Array.isArray(res) ? res : res && (res.events || res.result) || [];
          if (!q.entity_ids) {
            list = list.filter((e) => e.entity_id === entityId || e.event_type === entityId || String(e.name || "").toLowerCase().includes("flapsense"));
          }
          console.info("[flapsense-card] logbook/get_events raw entries:", list.length, list.length ? JSON.stringify(list[0]).slice(0, 200) : "");
          const before = (this._eventLog || []).length;
          this._mergeEventRecords(this._parseEventEntries(list));
          got = (this._eventLog || []).length - before;
          console.info("[flapsense-card] logbook/get_events", entityId, "->", got, "records");
        } catch (e) {
          console.info("[flapsense-card] logbook/get_events failed:", e.message || e);
        }
      }
      this._historyFetched = true;
      if (this._eventLog && this._eventLog.length) {
        const oldest = this._eventLog[this._eventLog.length - 1];
        console.info("[flapsense-card] records range:", new Date(oldest.ts * 1000).toISOString(), "-> now, total", this._eventLog.length);
      }
      try {
        const unsub = await this._hass.connection.subscribeMessage((msg) => {
          const ev = msg && msg.event;
          if (ev) this._mergeEventRecords(this._parseEventEntries([ev]));
        }, {
          type: "logbook/subscribe_events",
          start_time: start.toISOString(),
          entity_ids: [entityId],
        });
        setTimeout(() => {
          try { unsub(); } catch (e) {}
          this._historyFetched = true;
          console.info("[flapsense-card] subscribe_events done, total records:", (this._eventLog || []).length);
        }, 15000);
      } catch (e) {
        console.info("[flapsense-card] logbook/subscribe_events failed:", e.message || e);
      }
    }

    async _subscribeEvent(entityId) {
      if (this._eventSub || !this._hass || !this._hass.connection) return;
      try {
        this._eventSub = await this._hass.connection.subscribeMessage((msg) => {
          const d = (msg && msg.event) || {};
          const raw = String(d.event || d.dir || d.type || "").toUpperCase();
          const dir = raw.includes("EXIT") ? "out" : raw.includes("ENTRY") ? "in" : d.dir === "in" || d.dir === "out" ? d.dir : null;
          if (!dir) return;
          const ts = d.ts ? Number(d.ts) : Math.floor(Date.now() / 1000);
          const ang = Number(d.angle);
          this._eventLog = [{ ts, dir, angle: isFinite(ang) ? ang : null }].concat(this._eventLog || []).slice(0, 50);
          this._lastSignature = "";
          if (this._config && !this._config.host) this._update();
        }, { type: "subscribe_events", event_type: entityId });
      } catch (e) {
        this._eventSub = null;
      }
    }

    connectedCallback() {
      if (this._config && this._config.host) this._startPolling();
      else this._update();
    }

    disconnectedCallback() {
      this._stopPolling();
    }

    _startPolling() {
      this._stopPolling();
      this._poll();
      const ms = Math.max(2, this._config.refresh_interval || 5) * 1000;
      this._timer = setInterval(() => this._poll(), ms);
    }

    _stopPolling() {
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
    }

    async _api(path, options = {}) {
      const headers = Object.assign({}, options.headers || {});
      if (this._token) headers["Authorization"] = `Bearer ${this._token}`;
      const res = await fetch(`${this._config.host || this._config.link_url}${path}`, {
        credentials: "include",
        ...options,
        headers,
      });
      if ((res.status === 401 || res.status === 403) && this._config.password && !this._token) {
        await this._login();
        return this._api(path, options);
      }
      return res;
    }

    async _login() {
      const res = await fetch(`${this._config.host}/api/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: this._config.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.token) this._token = data.token;
    }

    async _poll() {
      if (!this._config.host) return;
      try {
        const statusRes = await this._api("/api/status");
        if (!statusRes.ok) throw new Error(`status ${statusRes.status}`);
        const status = await statusRes.json();
        let records = [];
        try {
          const pRes = await this._api("/api/passages");
          if (pRes.ok) {
            const buf = await pRes.arrayBuffer();
            const view = new DataView(buf);
            for (let i = 0; i + 5 <= view.byteLength; i += 5) {
              records.push({
                ts: view.getUint32(i, true),
                dir: view.getUint8(i + 4) === 1 ? "in" : "out",
              });
            }
          }
        } catch (e) {
          records = this._records || [];
        }
        this._records = records;
        this._data = this._buildFromStatus(status, records);
        this._offline = false;
        this._update();
      } catch (e) {
        this._offline = true;
        this._update();
      }
    }

    _buildFromStatus(status, records) {
      const angle = typeof status.angle === "number" ? status.angle : null;
      const presence = this._presenceFromEvent(status.last_event_type);
      const last = records.length ? records[records.length - 1] : null;
      const lastTs = last ? last.ts : status.last_event_ts || null;
      const lastDir = last ? last.dir : status.last_event_type === "EXIT" ? "out" : status.last_event_type === "ENTRY" ? "in" : null;
      return {
        angle,
        presence,
        lastDir,
        lastTs,
        total: status.passage_count != null ? status.passage_count : records.length,
        records,
      };
    }

    _presenceFromEvent(t) {
      if (t === "EXIT") return "outside";
      if (t === "ENTRY") return "inside";
      return "unknown";
    }

    _buildFromEntities() {
      const hass = this._hass;
      if (!hass) return null;
      const e = this._config.entities || {};
      const st = (id) => (id && hass.states[id] ? hass.states[id] : null);
      const presenceSt = st(e.presence);
      const lastSt = st(e.last_event);
      const angleSt = st(e.angle);
      const histSt = st(e.history);

      let presence = null;
      if (presenceSt) {
        const v = presenceSt.state.toLowerCase();
        if (v === "inside" || v === "dedans" || v === "in") presence = "inside";
        else if (v === "outside" || v === "dehors" || v === "out") presence = "outside";
        else presence = "unknown";
      } else if (lastSt) {
        presence = this._presenceFromEvent(lastSt.state);
      }

      let lastDir = null;
      let lastTs = null;
      if (lastSt) {
        lastDir = lastSt.state === "EXIT" ? "out" : lastSt.state === "ENTRY" ? "in" : null;
        lastTs = lastSt.attributes && lastSt.attributes.ts ? lastSt.attributes.ts : Math.floor(new Date(lastSt.last_changed).getTime() / 1000);
      }

      let records = [];
      if (histSt) {
        const list = histSt.attributes.passages || histSt.attributes.history || [];
        records = list.map((p) => (Array.isArray(p) ? { ts: p[0], dir: p[1] } : { ts: p.ts, dir: p.dir }));
      }
      records = records.concat(this._eventLog || []).sort((a, b) => a.ts - b.ts);
      const newest = records.length ? records[records.length - 1] : null;
      if (!lastTs && newest) {
        lastTs = newest.ts;
        lastDir = newest.dir;
      }
      if (newest && (!lastTs || newest.ts >= lastTs)) {
        lastTs = newest.ts;
        lastDir = newest.dir;
        if (!presence) presence = lastDir === "out" ? "outside" : "inside";
      }

      return {
        angle: angleSt && !isNaN(parseFloat(angleSt.state)) ? parseFloat(angleSt.state) : null,
        presence,
        lastDir,
        lastTs,
        total: e.total && st(e.total) ? Number(st(e.total).state) : records.length,
        peak: e.peak_hour && st(e.peak_hour) ? st(e.peak_hour).state : null,
        todayIn: e.today_in && st(e.today_in) ? Number(st(e.today_in).state) : null,
        todayOut: e.today_out && st(e.today_out) ? Number(st(e.today_out).state) : null,
        avgDay: e.avg_day && st(e.avg_day) ? Number(st(e.avg_day).state) : null,
        totalIn: e.total_in && st(e.total_in) ? Number(st(e.total_in).state) : null,
        totalOut: e.total_out && st(e.total_out) ? Number(st(e.total_out).state) : null,
        records,
      };
    }

    _update() {
      const data = this._config.host ? this._data : this._buildFromEntities();
      if (data && typeof data.angle === "number") {
        const nowMs = Date.now();
        const log = this._angleLog || [];
        if (!log.length || nowMs - log[log.length - 1].ts > 2000) {
          log.push({ ts: nowMs, angle: data.angle });
          this._angleLog = log.slice(-120);
        }
      }
      const sig = JSON.stringify(data) + (this._offline ? "|off" : "") + (this._angleLog || []).length;
      if (sig === this._lastSignature) return;
      this._lastSignature = sig;
      this._render(data);
    }

    _fmtTime(ts) {
      const L = this._lang;
      if (!ts) return "";
      const now = Math.floor(Date.now() / 1000);
      const diff = now - ts;
      const d = new Date(ts * 1000);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      const today = new Date();
      const isToday = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
      let rel;
      if (diff < 60) rel = L.now;
      else if (diff < 3600) rel = `${L.ago} ${Math.floor(diff / 60)} ${L.min}`.trim();
      else if (diff < 86400) rel = `${L.ago} ${Math.floor(diff / 3600)} ${L.h}`.trim();
      else rel = `${d.toLocaleDateString(this._config.lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short" })} ${L.at} ${hh}:${mm}`;
      if (isToday) return `${rel} · ${L.todayAt} ${hh}:${mm}`;
      return rel;
    }

    _count(n, one, many) {
      return `${n} ${n === 1 ? one : many}`;
    }

    _fmtDur(sec) {
      if (sec < 60) return `${Math.round(sec)}s`;
      const m = Math.floor(sec / 60);
      if (m < 60) return `${m}min`;
      const h = Math.floor(m / 60);
      const mm = m % 60;
      return `${h}h${String(mm).padStart(2, "0")}`;
    }

    _donutSvg(pIn, pOut, pUnk) {
      const C = { inside: "#4fc3f7", outside: "#8bc34a", unknown: "#d0d0d0" };
      const r = 15.9155;
      const seg = (pct, color, offset) =>
        pct > 0 ? `<circle cx="21" cy="21" r="${r}" fill="transparent" stroke="${color}" stroke-width="7" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"/>` : "";
      const s1 = seg(pIn, C.inside, 25);
      const s2 = seg(pOut, C.outside, 25 - pIn);
      const s3 = seg(pUnk, C.unknown, 25 - pIn - pOut);
      return `<svg viewBox="0 0 42 42" class="donut">
        ${s3}${s2}${s1}
        <text x="21" y="24" text-anchor="middle" font-size="8" font-weight="700" fill="var(--primary-text-color,#fff)">${pIn}%</text>
      </svg>`;
    }

    _todayTimes(records) {
      const now = new Date();
      const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 1000;
      const { segs } = this._presenceSegments(records || [], 1);
      let inside = 0;
      let outside = 0;
      for (const s of segs) {
        const a = Math.max(s.from, today0);
        const b = Math.min(s.to, now.getTime() / 1000);
        if (b <= a) continue;
        if (s.state === "inside") inside += b - a;
        else if (s.state === "outside") outside += b - a;
      }
      return { inside, outside };
    }

    _passagePhrase(dir) {
      const L = this._lang;
      return dir === "in" ? `${this._config.cat_name} ${L.cameIn}` : `${this._config.cat_name} ${L.wentOut}`;
    }

    _presenceLabel(p) {
      const L = this._lang;
      if (p === "inside") return L.inside;
      if (p === "outside") return L.outside;
      return L.unknown;
    }

    _presenceIcon(p) {
      return "mdi:cat";
    }

    _presenceColor(p) {
      if (p === "inside") return "#4fc3f7";
      if (p === "outside") return "#8bc34a";
      return "#d0d0d0";
    }

    _computeStats(records) {
      const now = new Date();
      let inCount = 0;
      let outCount = 0;
      let totalIn = 0;
      let totalOut = 0;
      let within30 = 0;
      const cutoff30 = (Date.now() - 30 * 86400 * 1000) / 1000;
      const hourBuckets = new Array(24).fill(0);
      for (const r of records) {
        const d = new Date(r.ts * 1000);
        hourBuckets[d.getHours()]++;
        if (r.dir === "in") totalIn++;
        else totalOut++;
        if (r.ts >= cutoff30) within30++;
        if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
          if (r.dir === "in") inCount++;
          else outCount++;
        }
      }
      let peak = null;
      let peakVal = 0;
      hourBuckets.forEach((v, h) => {
        if (v > peakVal) {
          peakVal = v;
          peak = `${h}h - ${(h + 1) % 24}h`;
        }
      });
      return { inCount, outCount, totalIn, totalOut, avg30: within30 / 30, peak, peakVal };
    }

    _presenceSegments(records, days) {
      const now = Math.floor(Date.now() / 1000);
      const nowD = new Date();
      const today0 = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime() / 1000;
      const start = today0 - (days - 1) * 86400;
      const sorted = (records || []).slice().sort((a, b) => a.ts - b.ts);
      let state = "unknown";
      let prevDir = null;
      let segStart = start;
      let sameDir = false;
      const segs = [];
      for (const r of sorted) {
        if (r.ts >= start) {
          segs.push({ from: segStart, to: r.ts, state });
          segStart = r.ts;
        }
        if (prevDir !== null && prevDir === r.dir) {
          state = "unknown";
          sameDir = true;
        } else {
          state = r.dir === "out" ? "outside" : "inside";
        }
        prevDir = r.dir;
      }
      segs.push({ from: segStart, to: now, state });
      return { segs: segs.filter((s) => s.to > start && s.from < now), sameDir };
    }

    _presenceSvg(records, days) {
      const L = this._lang;
      const W = 300;
      const H = 72;
      const now = Math.floor(Date.now() / 1000);
      const start = now - days * 86400;
      const { segs } = this._presenceSegments(records, days);
      const x = (t) => ((t - start) / (now - start)) * W;
      const level = { outside: 4, inside: 28, unknown: 52 };
      const band = 20;
      const colors = {
        outside: "#8bc34a",
        inside: "#4fc3f7",
        unknown: "var(--secondary-text-color, #888)",
      };
      let rects = "";
      for (const s of segs) {
        const x0 = Math.max(0, x(s.from));
        const x1 = Math.min(W, x(s.to));
        if (x1 <= x0) continue;
        const y = level[s.state] || level.unknown;
        rects += `<rect x="${x0.toFixed(1)}" y="${y}" width="${(x1 - x0).toFixed(1)}" height="${band}" rx="3" fill="${colors[s.state]}" fill-opacity="0.55"/>`;
      }
      let ticks = "";
      const dayMs = 86400;
      const firstDay = new Date(start * 1000);
      firstDay.setHours(0, 0, 0, 0);
      for (let d = new Date(firstDay); d.getTime() / 1000 <= now; d = new Date(d.getTime() + dayMs * 1000)) {
        const ts = d.getTime() / 1000;
        if (ts < start) continue;
        const xx = x(ts);
        ticks += `<line x1="${xx.toFixed(1)}" y1="${H}" x2="${xx.toFixed(1)}" y2="${H + 4}" stroke="var(--divider-color, #555)"/>`;
        const lbl = d.toLocaleDateString(this._config.lang === "en" ? "en-GB" : "fr-FR", { weekday: "short", day: "numeric" }).replace(".", "");
        ticks += `<text x="${xx.toFixed(1)}" y="${H + 13}" font-size="7" fill="var(--secondary-text-color, #999)" text-anchor="middle">${lbl}</text>`;
      }
      return `<svg class="presence-chart" viewBox="0 0 ${W} ${H + 16}" preserveAspectRatio="none">${rects}${ticks}</svg>`;
    }

    _dayPctChart(records, days) {
      const locale = this._config.lang === "en" ? "en-GB" : "fr-FR";
      const colors = { outside: "#8bc34a", inside: "#4fc3f7", unknown: "#d0d0d0" };
      const now = new Date();
      const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const { segs } = this._presenceSegments(records, days);
      const W = 300;
      const H = 104;
      const chartH = H - 18;
      const slot = W / days;
      const bw = Math.max(4, slot * 0.68);
      let bars = "";
      let labels = "";
      const labelEvery = days <= 10 ? 1 : Math.ceil(days / 8);
      for (let i = days - 1; i >= 0; i--) {
        const d0 = new Date(today0.getTime() - i * 86400000);
        const d1 = i === 0 ? now.getTime() : d0.getTime() + 86400000;
        const s0 = d0.getTime() / 1000;
        const s1 = d1 / 1000;
        let durIn = 0, durOut = 0, durUnk = 0;
        for (const s of segs) {
          const a = Math.max(s.from, s0);
          const b = Math.min(s.to, s1);
          if (b <= a) continue;
          if (s.state === "inside") durIn += b - a;
          else if (s.state === "outside") durOut += b - a;
          else durUnk += b - a;
        }
        const tot = durIn + durOut + durUnk;
        const idx = days - 1 - i;
        const x = idx * slot + (slot - bw) / 2;
        let y = chartH;
        let topY = chartH;
        if (tot > 0) {
          const hIn = (durIn / tot) * chartH;
          const hOut = (durOut / tot) * chartH;
          const hUnk = (durUnk / tot) * chartH;
          if (hIn > 0) { bars += `<rect x="${x.toFixed(1)}" y="${(y - hIn).toFixed(1)}" width="${bw.toFixed(1)}" height="${hIn.toFixed(1)}" fill="${colors.inside}" rx="1"/>`; y -= hIn; }
          if (hOut > 0) { bars += `<rect x="${x.toFixed(1)}" y="${(y - hOut).toFixed(1)}" width="${bw.toFixed(1)}" height="${hOut.toFixed(1)}" fill="${colors.outside}" rx="1"/>`; y -= hOut; }
          if (hUnk > 0) { bars += `<rect x="${x.toFixed(1)}" y="${(y - hUnk).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(hUnk, 1).toFixed(1)}" fill="${colors.unknown}" rx="1"/>`; y -= hUnk; }
          topY = y;
        }
        if (idx % labelEvery === 0) {
          const lbl = d0.toLocaleDateString(locale, { weekday: "short", day: "numeric" }).replace(".", "");
          labels += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 5}" font-size="7" fill="var(--secondary-text-color,#999)" text-anchor="middle">${lbl}</text>`;
          if (tot > 0) {
            const pIn = Math.round((durIn / tot) * 100);
            const pOut = Math.round((durOut / tot) * 100);
            const ly = topY - 3 > 8 ? topY - 3 : 8;
            const pctTxt = (durIn > 0 ? `<tspan fill="${colors.inside}">${pIn}%</tspan>` : "") +
              (durIn > 0 && durOut > 0 ? `<tspan fill="var(--secondary-text-color,#999)">/</tspan>` : "") +
              (durOut > 0 ? `<tspan fill="${colors.outside}">${pOut}%</tspan>` : "");
            if (pctTxt) labels += `<text x="${(x + bw / 2).toFixed(1)}" y="${ly}" font-size="7" font-weight="700" text-anchor="middle">${pctTxt}</text>`;
          }
        }
      }
      const axis = [0, 50, 100].map((p) => {
        const y = chartH - (p / 100) * chartH;
        return `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="var(--divider-color,#444)" stroke-dasharray="${p === 0 ? "" : "2 3"}"/>
          <text x="2" y="${(y - 2).toFixed(1)}" font-size="7" fill="var(--secondary-text-color,#888)">${p}%</text>`;
      }).join("");
      return `<svg class="pct-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${axis}${bars}${labels}</svg>`;
    }

    _dayBarsHtml(records, days, longLabels) {
      const locale = this._config.lang === "en" ? "en-GB" : "fr-FR";
      const now = new Date();
      const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const { segs } = this._presenceSegments(records, days);
      const colors = { outside: "#8bc34a", inside: "#4fc3f7", unknown: "#d0d0d0" };
      let rows = "";
      for (let i = 0; i < days; i++) {
        const d0 = new Date(today0.getTime() - i * 86400000);
        const d1 = i === 0 ? now.getTime() : d0.getTime() + 86400000;
        const s0 = d0.getTime() / 1000;
        const s1 = d1 / 1000;
        let bars = "";
        let durIn = 0;
        let durOut = 0;
        let durUnk = 0;
        for (const s of segs) {
          const a = Math.max(s.from, s0);
          const b = Math.min(s.to, s1);
          if (b <= a) continue;
          const w = ((b - a) / 86400) * 100;
          bars += `<span style="width:${w.toFixed(2)}%;background:${colors[s.state] || colors.unknown}"></span>`;
          if (s.state === "inside") durIn += b - a;
          else if (s.state === "outside") durOut += b - a;
          else durUnk += b - a;
        }
        if (!bars) bars = `<span style="width:100%;background:${colors.unknown}"></span>`;
        const tot = durIn + durOut + durUnk;
        let pct = "";
        if (tot > 0) {
          const pIn = Math.round((durIn / tot) * 100);
          const pOut = Math.round((durOut / tot) * 100);
          pct = `<span class="daybar-pct">` +
            (durIn > 0 ? `<span><i style="background:${colors.inside}"></i>${pIn}%</span>` : "") +
            (durOut > 0 ? `<span><i style="background:${colors.outside}"></i>${pOut}%</span>` : "") +
            `</span>`;
        } else {
          pct = `<span class="daybar-pct"></span>`;
        }
        let lbl;
        if (longLabels) {
          lbl = d0.toLocaleDateString(locale, { weekday: "long", day: "numeric" }).toLowerCase();
        } else {
          lbl = d0.toLocaleDateString(locale, { weekday: "short", day: "numeric" }).replace(".", "");
        }
        rows += `<div class="daybar-row"><span class="daybar-label${longLabels ? " long" : ""}">${lbl}</span><div class="daybar">${bars}<span class="tick" style="left:25%"></span><span class="tick" style="left:50%"></span><span class="tick" style="left:75%"></span></div>${pct}</div>`;
      }
      const axis = `<div class="daybar-row"><span class="daybar-label"></span><div class="daybar daybar-axis"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div><span class="daybar-pct" style="font-size:9px">% dedans/dehors</span></div>`;
      return axis + rows;
    }

    _sparklineSvg(samples) {
      if (!samples || samples.length < 2) return "";
      const W = 260;
      const H = 40;
      const angles = samples.map((s) => s.angle);
      const min = Math.min(...angles);
      const max = Math.max(...angles);
      const span = max - min || 1;
      const pts = samples.map((s, i) => {
        const x = (i / (samples.length - 1)) * W;
        const y = H - 4 - ((s.angle - min) / span) * (H - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      const zeroY = H - 4 - ((0 - min) / span) * (H - 8);
      return `<svg viewBox="0 0 ${W} ${H}" class="sparkline" preserveAspectRatio="none">
        <line x1="0" y1="${zeroY.toFixed(1)}" x2="${W}" y2="${zeroY.toFixed(1)}" stroke="var(--divider-color,#555)" stroke-dasharray="3 3"/>
        <polyline points="${pts.join(" ")}" fill="none" stroke="var(--primary-color,#03a9f4)" stroke-width="1.6"/>
      </svg>
      <div class="spark-stats">${this._lang.minLbl} ${min.toFixed(1)}° · ${this._lang.maxLbl} ${max.toFixed(1)}°</div>`;
    }

    _gaugeSvg(angle) {
      const a = clamp(angle == null ? 0 : angle, -90, 90);
      return `
      <svg viewBox="0 0 120 72" class="gauge">
        <path d="M12 62 A 48 48 0 0 1 108 62" fill="none" stroke="var(--divider-color, #444)" stroke-width="9" stroke-linecap="round"/>
        <line x1="60" y1="62" x2="60" y2="20" stroke="var(--primary-text-color, #fff)" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 60 62)"/>
        <circle cx="60" cy="62" r="5" fill="var(--primary-text-color, #fff)"/>
      </svg>`;
    }

    _render(data) {
      if (!this._root) {
        this._root = this.attachShadow({ mode: "open" });
        this._root.innerHTML = `
        <style>
          :host { display: block; }
          .card {
            position: relative;
            overflow: hidden;
            background: var(--card-background-color, #1c1c1e);
            border-radius: var(--ha-card-border-radius, 16px);
            padding: 16px;
            color: var(--primary-text-color, #fff);
            box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0,0,0,.3));
            font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif);
          }
          .link-btn {
            display: inline-flex; align-items: center; gap: 8px; margin-top: 12px;
            background: var(--primary-color, #03a9f4); color: #fff; border: none;
            border-radius: 999px; padding: 8px 16px; font-size: 13px; font-weight: 600;
            cursor: pointer; font-family: inherit;
          }
          .link-btn:hover { filter: brightness(1.1); }
          .link-btn ha-icon { --mdc-icon-size: 18px; }
          .paw-mark {
            position: absolute; top: 10px; left: 12px;
            --mdc-icon-size: 26px; opacity: .9;
            pointer-events: none;
          }
          .gear-btn {
            position: absolute; top: 8px; right: 8px;
            background: transparent; border: none; cursor: pointer;
            color: var(--secondary-text-color, #aaa); padding: 6px; border-radius: 50%;
          }
          .gear-btn:hover { color: var(--primary-color, #03a9f4); background: rgba(255,255,255,.06); }
          .gear-btn ha-icon { --mdc-icon-size: 22px; display: block; }
          .gear-btn.open { color: var(--primary-color, #4fc3f7); }
          .settings { margin-top: 14px; border: 1px solid var(--divider-color, rgba(255,255,255,.12)); border-radius: 14px; padding: 12px 14px; }
          .settings-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--secondary-text-color, #aaa); }
          .settings-gauge { display: flex; justify-content: center; margin-top: 8px; }
          .settings-gauge .gauge { width: 120px; height: 72px; }
          .settings-gauge .gauge-val { font-size: 16px; }
          .settings-gauge .gauge-label { font-size: 11px; }
          .angle-hist { margin-top: 10px; border-top: 1px solid var(--divider-color, rgba(255,255,255,.1)); padding-top: 8px; }
          .angle-hist-title { font-size: 11px; color: var(--secondary-text-color, #999); margin-bottom: 4px; }
          .sparkline { width: 100%; height: 40px; display: block; }
          .spark-stats { font-size: 11px; color: var(--secondary-text-color, #999); margin-top: 2px; }
          .hero { display: flex; align-items: center; gap: 14px; }
          .hero-icon { --mdc-icon-size: 44px; color: var(--primary-color, #03a9f4); flex-shrink: 0; }
          .hero-text { flex: 1; min-width: 0; }
          .presence-label { font-size: 22px; font-weight: 700; }
          .last { font-size: 13px; color: var(--secondary-text-color, #aaa); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .gauge-box { text-align: center; flex-shrink: 0; }
          .gauge { width: 86px; height: 52px; display: block; }
          .gauge-val { font-size: 13px; font-weight: 600; color: var(--secondary-text-color, #aaa); margin-top: -6px; }
          .gauge-label { font-size: 10px; color: var(--secondary-text-color, #888); text-transform: uppercase; letter-spacing: .04em; }
          .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-top: 14px; }
          .kpi {
            background: var(--ha-card-background, rgba(255,255,255,.06));
            border: 1px solid var(--divider-color, rgba(255,255,255,.12));
            border-radius: 14px; padding: 12px 14px;
          }
          .kpi .k { color: var(--secondary-text-color, #aaa); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
          .kpi .v { font-size: 24px; font-weight: 700; margin-top: 4px; }
          .kpi .s { color: var(--secondary-text-color, #999); font-size: 12px; margin-top: 2px; }
          .donut-box { display: flex; justify-content: center; margin-top: 4px; }
          .donut { width: 56px; height: 56px; }
          .donut-legend { display: flex; gap: 8px; justify-content: center; flex-wrap: nowrap; white-space: nowrap; font-size: 11px; }
          .donut-legend i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; margin-right: 3px; }
          .daystats { margin-top: 16px; }
          .daybar-row { display: flex; align-items: center; gap: 8px; margin-top: 5px; }
          .daybar-label { width: 58px; flex-shrink: 0; font-size: 11px; color: var(--secondary-text-color, #aaa); text-align: right; }
          .daybar-label.long { width: 74px; font-size: 11px; }
          .daybar { flex: 1; height: 14px; border-radius: 5px; background: rgba(255,255,255,.05); overflow: hidden; display: flex; position: relative; }
          .daybar span { display: block; height: 100%; }
          .daybar .tick { position: absolute; top: 0; bottom: 0; width: 1px; background: rgba(255,255,255,.28); }
          .daybar-axis { height: 14px; background: transparent; display: flex; justify-content: space-between; font-size: 9px; color: var(--secondary-text-color, #888); padding: 0 2px; }
          .daybar-pct { width: 104px; flex-shrink: 0; font-size: 10px; color: var(--secondary-text-color, #aaa); display: flex; gap: 7px; align-items: center; }
          .daybar-pct i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; margin-right: 3px; }
          .pct-chart { width: 100%; height: 130px; display: block; margin-top: 8px; }
          .chart-title { font-size: 12px; font-weight: 700; color: var(--primary-text-color, #fff); margin-top: 10px; }
          .presence { margin-top: 16px; }
          .presence-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
          .presence-title { font-size: 13px; font-weight: 700; }
          .presence-sub { font-size: 11px; color: var(--secondary-text-color, #999); margin-left: 6px; }
          .range-toggle { display: inline-flex; border: 1px solid var(--divider-color, rgba(255,255,255,.15)); border-radius: 999px; overflow: hidden; }
          .range-btn { background: transparent; border: none; color: var(--secondary-text-color, #aaa); font-size: 11px; font-weight: 700; padding: 3px 10px; cursor: pointer; }
          .range-btn.active { background: var(--primary-color, #03a9f4); color: #fff; }
          .presence-chart { width: 100%; height: 96px; margin-top: 8px; display: block; }
          .legend { display: flex; gap: 12px; margin-top: 6px; font-size: 11px; color: var(--secondary-text-color, #aaa); flex-wrap: wrap; }
          .legend .sw { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 5px; }
          .presence-note { font-size: 11px; color: var(--warning-color, #ffb300); margin-top: 6px; }
          .presence-empty { font-size: 12px; color: var(--secondary-text-color, #999); text-align: center; padding: 18px 0; }
          .history { margin-top: 14px; }
          .history-title { font-size: 13px; font-weight: 700; color: var(--secondary-text-color, #aaa); margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
          .history-title .history-more { cursor: pointer; color: var(--secondary-text-color, #aaa); display: inline-flex; }
          .history-title .history-more:hover { color: var(--primary-color, #4fc3f7); }
          .history-list { background: rgba(255,255,255,.04); border-radius: 12px; overflow: hidden; }
          .history-more { cursor: pointer; justify-content: center; color: var(--secondary-text-color, #aaa); font-weight: 700; letter-spacing: 2px; }
          .history-more:hover { background: rgba(255,255,255,.05); }
          .row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; font-size: 13px; border-bottom: 1px solid var(--divider-color, rgba(255,255,255,.08)); }
          .row:last-child { border-bottom: none; }
          .dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
          .dot.in { background: #4fc3f7; }
          .dot.out { background: #8bc34a; }
          .phrase { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .time { color: var(--secondary-text-color, #999); font-size: 12px; white-space: nowrap; }
          .empty, .offline { color: var(--secondary-text-color, #999); font-size: 13px; text-align: center; padding: 12px 0 4px; }
        </style>
        <div class="card"><ha-icon class="paw-mark" id="flapsense-paw" icon="mdi:paw"></ha-icon><button class="gear-btn" id="flapsense-gear" title="Paramètres"><ha-icon icon="mdi:cog"></ha-icon></button><div class="body"></div></div>`;
        if (!this._gearBound) {
          this._gearBound = true;
          this._root.querySelector("#flapsense-gear").addEventListener("click", () => {
            this._settingsOpen = !this._settingsOpen;
            this._lastSignature = "";
            this._update();
          });
        }
      }
      const L = this._lang;
      const body = this._root.querySelector(".body");
      if (this._offline) {
        body.innerHTML = `<div class="offline">${L.offline}</div>`;
        return;
      }
      if (!data) {
        body.innerHTML = `<div class="empty">${L.noData}</div>`;
        return;
      }
      const cfg = this._config;
      const stats = this._computeStats(data.records || []);
      const presence = data.presence;
      const heroLast = data.lastDir
        ? `${this._passagePhrase(data.lastDir)} · ${this._fmtTime(data.lastTs)}`
        : "";

      let hero = `
        <div class="hero">
          <ha-icon class="hero-icon" icon="${this._presenceIcon(presence)}" style="color:${this._presenceColor(presence)}"></ha-icon>
          <div class="hero-text">
            <div class="presence-label">${this._presenceLabel(presence)}</div>
            <div class="last">${heroLast}</div>
          </div>
        </div>`;

      let settingsHtml = "";
      if (cfg.show_angle) {
        const open = !!this._settingsOpen;
        settingsHtml = `
        <div class="settings" style="${open ? "" : "display:none"}">
          <div class="settings-title" title="${L.tipAngle}">${L.settingsTitle}</div>
          <div class="settings-gauge">
            <div class="gauge-box">
              ${this._gaugeSvg(data.angle)}
              <div class="gauge-val">${data.angle != null ? data.angle.toFixed(1) + "°" : "—"}</div>
              <div class="gauge-label">${L.angle}</div>
            </div>
          </div>
          ${this._angleLog && this._angleLog.length > 1 ? `<div class="angle-hist"><div class="angle-hist-title">${L.angleHist}</div>${this._sparklineSvg(this._angleLog)}</div>` : ""}
          ${this._angleHistory && this._angleHistory.length > 1 ? `<div class="angle-hist"><div class="angle-hist-title">${L.angleCurve}</div>${this._angleChartSvg(this._angleHistory)}</div>` : ""}
          ${(() => { const a = this._avgAngles(data.records || []); return (a.in != null || a.out != null) ? `<div class="angle-hist"><div class="angle-hist-title">${L.angle}</div><div class="spark-stats">${a.in != null ? `➡ ${L.avgEntry} ${a.in.toFixed(1)}°` : ""}${a.in != null && a.out != null ? " · " : ""}${a.out != null ? `⬅ ${L.avgExit} ${a.out.toFixed(1)}°` : ""}</div></div>` : ""; })()}
        </div>`;
      }

      let statsHtml = "";
      if (cfg.show_stats) {
        const todayIn = data.todayIn != null ? data.todayIn : stats.inCount;
        const todayOut = data.todayOut != null ? data.todayOut : stats.outCount;
        const avgRaw = data.avgDay != null ? data.avgDay : stats.avg30;
        const avg = isFinite(avgRaw) ? avgRaw.toFixed(1) : "—";
        const peak = data.peak || stats.peak || "—";
        const peakSub = stats.peakVal > 0 ? this._count(stats.peakVal, L.passage1 || "passage", L.passages) : "";
        const totalIn = data.totalIn != null ? data.totalIn : stats.totalIn;
        const totalOut = data.totalOut != null ? data.totalOut : stats.totalOut;
        const entryWord = this._config.lang === "en" ? (totalIn === 1 ? "entry" : "entries") : (totalIn === 1 ? "entrée" : "entrées");
        const exitWord = this._config.lang === "en" ? (totalOut === 1 ? "exit" : "exits") : (totalOut === 1 ? "sortie" : "sorties");
        const totalSub = (totalIn > 0 || totalOut > 0) ? `${totalIn} ${entryWord} · ${totalOut} ${exitWord}` : "";
        const todayEntryWord = this._config.lang === "en" ? (todayIn === 1 ? "entry" : "entries") : (todayIn === 1 ? "entrée" : "entrées");
        const todayExitWord = this._config.lang === "en" ? (todayOut === 1 ? "exit" : "exits") : (todayOut === 1 ? "sortie" : "sorties");
        const times = this._todayTimes(data.records || []);
        const elapsed = (Date.now() / 1000) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime() / 1000;
        const tUnk = Math.max(0, elapsed - times.inside - times.outside);
        const tTot = times.inside + times.outside + tUnk;
        const pIn = tTot > 0 ? Math.round((times.inside / tTot) * 100) : 0;
        const pOut = tTot > 0 ? Math.round((times.outside / tTot) * 100) : 0;
        const pUnk = 100 - pIn - pOut;
        const timeKpi = tTot > 0 ? `
          <div class="kpi" title="${L.tipTime}">
            <div class="k">${L.kpiTime}</div>
            <div class="donut-box">${this._donutSvg(pIn, pOut, Math.max(0, pUnk))}</div>
            <div class="s donut-legend">
              <span><i style="background:#4fc3f7"></i>${pIn}% ${L.inside.toLowerCase()}</span>
              <span><i style="background:#8bc34a"></i>${pOut}% ${L.outside.toLowerCase()}</span>
            </div>
          </div>` : "";
        statsHtml = `
        <div class="kpis">
          <div class="kpi" title="${L.tipToday}"><div class="k">${L.today}</div><div class="v">${todayIn + todayOut}</div><div class="s">${todayIn} ${todayEntryWord} · ${todayOut} ${todayExitWord}</div></div>
          ${timeKpi}
          <div class="kpi" title="${L.tipAvg}"><div class="k">${L.avgDay}</div><div class="v">${avg}</div><div class="s">${L.over30d}</div></div>
          <div class="kpi" title="${L.tipPeak}"><div class="k">${L.peak}</div><div class="v">${peak}</div><div class="s">${peakSub}</div></div>
          <div class="kpi" title="${L.tipTotal}"><div class="k">${L.totalPassages}</div><div class="v">${data.total != null ? data.total : "—"}</div><div class="s">${totalSub}</div></div>
        </div>`;
      }

      let presenceHtml = "";
      if (cfg.show_presence) {
        const recs = data.records || [];
        const range = this._rangeDays || 7;
        const { sameDir } = this._presenceSegments(recs, range);
        const legend = `
          <div class="legend">
            <span><span class="sw" style="background:#8bc34a"></span>${L.outside}</span>
            <span><span class="sw" style="background:#4fc3f7"></span>${L.inside}</span>
            <span><span class="sw" style="background:#d0d0d0"></span>${L.unknown}</span>
          </div>`;
        presenceHtml = `
        <div class="presence">
          <div class="presence-head">
            <span title="${L.tipPresence}"><span class="presence-title">${L.presenceTitle}</span></span>
            <span class="range-toggle">
              <button class="range-btn ${range === 7 ? "active" : ""}" data-range="7">${L.d7}</button>
              <button class="range-btn ${range === 30 ? "active" : ""}" data-range="30">${L.d30}</button>
              <button class="range-btn ${range === 365 ? "active" : ""}" data-range="365">${L.d365}</button>
            </span>
          </div>
          ${recs.length ? this._dayBarsHtml(recs, range, false) : `<div class="presence-empty">${L.noPassage}</div>`}
          ${legend}
          ${sameDir ? `<div class="presence-note">${L.sameDirNote}</div>` : ""}
        </div>`;
      }

      let daystatsHtml = "";
      if (cfg.show_daystats) {
        const srange = this._statsRange || 7;
        const recs2 = data.records || [];
        const statsOpen = !!this._statsOpen;
        daystatsHtml = `
        <div class="daystats">
          <div class="presence-head stats-toggle" data-toggle="stats" title="${L.tipStats}" style="cursor:pointer">
            <span><span class="presence-title">${L.statsTitle}</span></span>
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span class="range-toggle" style="${statsOpen ? "" : "display:none"}">
                <button class="range-btn stats-range ${srange === 7 ? "active" : ""}" data-range="7" data-kind="stats">${L.d7}</button>
                <button class="range-btn stats-range ${srange === 30 ? "active" : ""}" data-range="30" data-kind="stats">${L.d30}</button>
                <button class="range-btn stats-range ${srange === 365 ? "active" : ""}" data-range="365" data-kind="stats">${L.d365}</button>
              </span>
              <ha-icon class="chev" icon="${statsOpen ? "mdi:chevron-up" : "mdi:chevron-down"}" style="--mdc-icon-size:18px;color:var(--secondary-text-color,#aaa)"></ha-icon>
            </span>
          </div>
          <div class="stats-body" style="${statsOpen ? "" : "display:none"}">
          <div class="chart-title">${L.chartTitle}</div>
          ${recs2.length ? this._dayPctChart(recs2, srange) + `
          <div class="legend">
            <span><span class="sw" style="background:#4fc3f7"></span>${L.inside}</span>
            <span><span class="sw" style="background:#8bc34a"></span>${L.outside}</span>
            <span><span class="sw" style="background:#d0d0d0"></span>${L.unknown}</span>
          </div>` : `<div class="presence-empty">${L.noPassage}</div>`}
          </div>
        </div>`;
      }

      let historyHtml = "";
      if (cfg.show_history) {
        const allRows = (data.records || []).slice(-(cfg.history_length || 8)).reverse();
        const collapsed = cfg.history_collapsed != null ? cfg.history_collapsed : 3;
        const expanded = !!this._historyExpanded;
        const rows = expanded ? allRows : allRows.slice(0, collapsed);
        const moreLink = allRows.length > collapsed ? `<ha-icon class="history-more" icon="${expanded ? "mdi:chevron-up" : "mdi:chevron-down"}" style="--mdc-icon-size:18px"></ha-icon>` : "";
        historyHtml = `<div class="history" title="${L.tipHistory}"><div class="history-title">${L.history}${moreLink}</div>`;
        if (allRows.length) {
          historyHtml += `<div class="history-list">` + rows.map((r) => `
            <div class="row">
              <span class="dot ${r.dir}"></span>
              <span class="phrase">${this._passagePhrase(r.dir)}${r.angle != null ? ` · ${Number(r.angle).toFixed(1)}°` : ""}</span>
              <span class="time">${this._fmtTime(r.ts)}</span>
            </div>`).join("") + `</div>`;
        } else {
          historyHtml += `<div class="empty">${L.noData}</div>`;
        }
        historyHtml += `</div>`;
      }

      let linkHtml = "";
      if (cfg.show_link && cfg.link_url) {
        linkHtml = `<button class="link-btn" id="flapsense-link"><ha-icon icon="mdi:cat"></ha-icon><span>${cfg.link_name}</span></button>`;
      }

      body.innerHTML = hero + settingsHtml + statsHtml + presenceHtml + daystatsHtml + historyHtml + linkHtml;
      const gear = this._root.querySelector("#flapsense-gear");
      if (gear) gear.classList.toggle("open", !!this._settingsOpen);
      const pawMark = this._root.querySelector("#flapsense-paw");
      if (pawMark) pawMark.style.color = this._presenceColor(data.presence);
      const linkBtn = body.querySelector("#flapsense-link");
      if (linkBtn) {
        linkBtn.addEventListener("click", () => window.open(cfg.link_url, "_blank", "noopener"));
      }
      body.querySelectorAll(".stats-toggle").forEach((b) => {
        b.addEventListener("click", (ev) => {
          if (ev.target.closest(".range-btn")) return;
          this._statsOpen = !this._statsOpen;
          this._lastSignature = "";
          this._update();
        });
      });
      body.querySelectorAll(".history-more").forEach((b) => {
        b.addEventListener("click", () => {
          this._historyExpanded = !this._historyExpanded;
          this._lastSignature = "";
          this._update();
        });
      });
      body.querySelectorAll(".range-btn").forEach((b) => {
        b.addEventListener("click", () => {
          if (b.dataset.kind === "stats") this._statsRange = Number(b.dataset.range);
          else this._rangeDays = Number(b.dataset.range);
          this._lastSignature = "";
          this._update();
        });
      });
    }
  }

  if (!customElements.get(CARD_TAG)) {
    customElements.define(CARD_TAG, FlapSenseCard);
  }
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TAG,
    name: "FlapSense Card",
    description: "Dashboard card for FlapSense (ESP32 cat-flap tracker): cat presence, live flap angle, passage stats and history.",
    preview: true,
  });
})();
