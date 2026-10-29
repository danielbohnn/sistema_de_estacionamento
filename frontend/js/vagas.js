// RF05 - Controle de Vagas em Tempo Real

const Vagas = (() => {
  const API_URL = "http://localhost:8000";
  const POLL_INTERVAL_MS = 3000;
  const SIMULATION_TICK_MS = 6000;
  const STORAGE_KEY = "estacionamento.vagasSimuladas";

  const STATUS_LABELS = {
    available: "Livre",
    occupied: "Ocupada",
    reserved: "Reservada",
    maintenance: "Manutenção",
  };

  const TYPE_LABELS = {
    standard: "Padrão",
    accessible: "PcD",
  };

  const PLATE_REGEX = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;

  let spaces = [];
  let previousStatus = new Map();
  let simulated = false;
  let modeInitialized = false;
  let selectedSpaceId = null;
  let simulationTimer = null;

  const el = (id) => document.getElementById(id);

  function randomPlate() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const pick = () => letters[Math.floor(Math.random() * letters.length)];
    const digit = () => Math.floor(Math.random() * 10);
    return `${pick()}${pick()}${pick()}${digit()}${pick()}${digit()}${digit()}`;
  }

  function createSimulatedSpaces() {
    const list = [];
    let id = 1;
    for (let floor = 1; floor <= 2; floor++) {
      for (let i = 0; i < 12; i++) {
        const roll = Math.random();
        const status =
          roll < 0.45 ? "occupied" : roll < 0.55 ? "reserved" : roll < 0.6 ? "maintenance" : "available";
        list.push({
          parking_space_id: id,
          floor,
          type: i < 2 ? "accessible" : "standard",
          status,
          vehicle_id: status === "occupied" || status === "reserved" ? randomPlate() : null,
        });
        id++;
      }
    }
    return list;
  }

  function loadSimulated() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {
      /* dados corrompidos: recria abaixo */
    }
    const created = createSimulatedSpaces();
    saveSimulated(created);
    return created;
  }

  function saveSimulated(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function simulateMovement() {
    if (!simulated) return;
    const list = loadSimulated();
    const candidates = list.filter(
      (s) => s.parking_space_id !== selectedSpaceId && (s.status === "available" || s.status === "occupied"),
    );
    if (!candidates.length) return;

    const target = candidates[Math.floor(Math.random() * candidates.length)];
    if (target.status === "available") {
      target.status = "occupied";
      target.vehicle_id = randomPlate();
    } else {
      target.status = "available";
      target.vehicle_id = null;
    }
    saveSimulated(list);
    applySpaces(list);
  }

  async function fetchFromApi() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch(`${API_URL}/parking_spaces`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      return data.parking_spaces || [];
    } finally {
      clearTimeout(timeout);
    }
  }

  async function refresh() {
    try {
      const list = await fetchFromApi();
      setMode(false);
      applySpaces(list);
    } catch {
      setMode(true);
      applySpaces(loadSimulated());
    }
  }

  function setMode(isSimulated) {
    if (modeInitialized && simulated === isSimulated) return;
    modeInitialized = true;
    simulated = isSimulated;

    el("sim-alert").classList.toggle("hidden", !simulated);
    el("live-dot").classList.toggle("offline", simulated);
    el("live-text").textContent = simulated ? "Modo simulado" : "Ao vivo (API)";

    if (simulated && simulationTimer === null) {
      simulationTimer = setInterval(simulateMovement, SIMULATION_TICK_MS);
    } else if (!simulated && simulationTimer !== null) {
      clearInterval(simulationTimer);
      simulationTimer = null;
    }
  }

  function applySpaces(list) {
    spaces = list;
    updateFloorFilter();
    renderStats();
    renderGrid();
    el("last-update").textContent = `Última atualização: ${new Date().toLocaleTimeString("pt-BR")}`;
  }

  function updateFloorFilter() {
    const select = el("filter-floor");
    const floors = [...new Set(spaces.map((s) => s.floor))].sort((a, b) => a - b);
    const current = select.value;
    const existing = [...select.options].slice(1).map((o) => o.value);
    if (existing.join() === floors.join()) return;

    select.innerHTML = '<option value="">Todos</option>';
    floors.forEach((floor) => {
      const option = document.createElement("option");
      option.value = floor;
      option.textContent = `${floor}º andar`;
      select.appendChild(option);
    });
    select.value = floors.map(String).includes(current) ? current : "";
  }

  function renderStats() {
    const count = (status) => spaces.filter((s) => s.status === status).length;
    const total = spaces.length;
    const occupied = count("occupied");
    const occupancy = total ? Math.round(((occupied + count("reserved")) / total) * 100) : 0;

    el("stat-total").textContent = total;
    el("stat-available").textContent = count("available");
    el("stat-occupied").textContent = occupied;
    el("stat-reserved").textContent = count("reserved");
    el("stat-maintenance").textContent = count("maintenance");
    el("occupancy-fill").style.width = `${occupancy}%`;
    el("occupancy-text").textContent = `${occupancy}% de ocupação`;
  }

  function filteredSpaces() {
    const floor = el("filter-floor").value;
    const status = el("filter-status").value;
    const type = el("filter-type").value;
    const plate = el("filter-plate").value.trim().toUpperCase().replace("-", "");

    return spaces.filter(
      (s) =>
        (!floor || String(s.floor) === floor) &&
        (!status || s.status === status) &&
        (!type || s.type === type) &&
        (!plate || (s.vehicle_id || "").toUpperCase().replace("-", "").includes(plate)),
    );
  }

  function renderGrid() {
    const container = el("spaces-container");
    const list = filteredSpaces();
    container.innerHTML = "";

    if (!list.length) {
      container.innerHTML = '<p class="empty">Nenhuma vaga encontrada com os filtros aplicados.</p>';
      return;
    }

    const byFloor = new Map();
    list.forEach((s) => {
      if (!byFloor.has(s.floor)) byFloor.set(s.floor, []);
      byFloor.get(s.floor).push(s);
    });

    [...byFloor.keys()].sort((a, b) => a - b).forEach((floor) => {
      const floorSpaces = byFloor.get(floor).sort((a, b) => a.parking_space_id - b.parking_space_id);
      const free = floorSpaces.filter((s) => s.status === "available").length;

      const section = document.createElement("div");
      section.className = "floor";
      section.innerHTML = `<h3>${floor}º andar — ${free} livre(s) de ${floorSpaces.length}</h3>`;

      const grid = document.createElement("div");
      grid.className = "spaces-grid";

      floorSpaces.forEach((space) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `space ${space.status}`;
        const prev = previousStatus.get(space.parking_space_id);
        if (prev && prev !== space.status) button.classList.add("changed");

        button.innerHTML = `
          <span class="number">Vaga ${String(space.parking_space_id).padStart(2, "0")}</span>
          <span class="meta">${STATUS_LABELS[space.status] || space.status} · ${TYPE_LABELS[space.type] || space.type}</span>
          <span class="plate">${space.vehicle_id || "&nbsp;"}</span>
        `;
        button.addEventListener("click", () => openSpaceDialog(space.parking_space_id));
        grid.appendChild(button);
      });

      section.appendChild(grid);
      container.appendChild(section);
    });

    previousStatus = new Map(spaces.map((s) => [s.parking_space_id, s.status]));
  }

  function openSpaceDialog(spaceId) {
    const space = spaces.find((s) => s.parking_space_id === spaceId);
    if (!space) return;
    selectedSpaceId = spaceId;

    const dialog = el("space-dialog");
    el("space-dialog-title").textContent = `Vaga ${String(space.parking_space_id).padStart(2, "0")}`;
    el("space-dialog-info").innerHTML = `
      <p><strong>Andar:</strong> ${space.floor}º &nbsp; <strong>Tipo:</strong> ${TYPE_LABELS[space.type] || space.type}</p>
      <p><strong>Status:</strong> ${STATUS_LABELS[space.status] || space.status}
      ${space.vehicle_id ? `&nbsp; <strong>Veículo:</strong> ${space.vehicle_id}` : ""}</p>
      ${simulated ? "" : '<p class="alert alert-info">Alterações de status serão habilitadas quando a API expuser os endpoints de ocupação.</p>'}
    `;

    const plateField = el("space-plate-field");
    const plateInput = el("space-plate");
    plateInput.value = "";
    el("space-plate-error").textContent = "";
    plateField.classList.toggle("hidden", !simulated || space.status !== "available");

    const actions = el("space-dialog-actions");
    actions.innerHTML = "";
    const addAction = (label, cls, handler) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn ${cls}`;
      btn.textContent = label;
      btn.addEventListener("click", handler);
      actions.appendChild(btn);
    };

    if (simulated) {
      if (space.status === "available") {
        addAction("Reservar", "btn-outline", () => changeStatus(space, "reserved", true));
        addAction("Manutenção", "btn-outline", () => changeStatus(space, "maintenance"));
        addAction("Ocupar", "btn-primary", () => changeStatus(space, "occupied", true));
      } else if (space.status === "occupied") {
        addAction("Liberar vaga", "btn-primary", () => changeStatus(space, "available"));
      } else {
        addAction("Tornar livre", "btn-primary", () => changeStatus(space, "available"));
      }
    }
    addAction("Fechar", "btn-outline", () => dialog.close());

    dialog.showModal();
  }

  function changeStatus(space, status, needsPlate = false) {
    let plate = null;
    if (needsPlate) {
      plate = el("space-plate").value.trim().toUpperCase();
      if (!PLATE_REGEX.test(plate)) {
        el("space-plate-error").textContent = "Placa inválida. Use o formato ABC1234 ou ABC1D23.";
        return;
      }
    }

    const list = loadSimulated();
    const target = list.find((s) => s.parking_space_id === space.parking_space_id);
    target.status = status;
    target.vehicle_id = plate;
    saveSimulated(list);
    applySpaces(list);

    el("space-dialog").close();
    Painel.toast(`Vaga ${target.parking_space_id} agora está ${STATUS_LABELS[status].toLowerCase()}.`);
  }

  function init() {
    el("api-url").textContent = API_URL;
    ["filter-floor", "filter-status", "filter-type"].forEach((id) =>
      el(id).addEventListener("change", renderGrid),
    );
    el("filter-plate").addEventListener("input", renderGrid);
    el("space-dialog").addEventListener("close", () => (selectedSpaceId = null));

    window.addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEY && simulated) applySpaces(loadSimulated());
    });

    refresh();
    setInterval(refresh, POLL_INTERVAL_MS);
  }

  return { init };
})();
