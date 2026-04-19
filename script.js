// LOGIN SEM SELECT
function login() {
  const user = document.getElementById("user").value;
  const pass = document.getElementById("pass").value;

  if (user === "admin" && pass === "123") {
    localStorage.setItem("auth", "admin");
    window.location.href = "dashboard.html";
    return;
  }

  const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

  const usuario = usuarios.find(u => u.email === user && u.senha === pass);

  if (usuario) {
    localStorage.setItem("auth", "cliente");
    localStorage.setItem("clienteNome", usuario.nome);
    localStorage.setItem("clienteFilial", usuario.filial);
    window.location.href = "dashboard.html";
  } else {
    alert("Login inválido");
  }
}

// CADASTRO
function cadastrar() {
  const nome = document.getElementById("nome").value;
  const sobrenome = document.getElementById("sobrenome").value;
  const email = document.getElementById("email").value;
  const telefone = document.getElementById("telefone").value;
  const endereco = document.getElementById("endereco").value;
  const filial = document.getElementById("filial").value;
  const senha = document.getElementById("senha").value;

  if (!nome || !sobrenome || !email || !telefone || !endereco || !filial || !senha) {
    alert("Preencha tudo");
    return;
  }

  let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

  if (usuarios.find(u => u.email === email)) {
    alert("Email já cadastrado");
    return;
  }

  usuarios.push({ nome, sobrenome, email, telefone, endereco, filial, senha });

  localStorage.setItem("usuarios", JSON.stringify(usuarios));

  alert("Cadastro realizado!");
  window.location.href = "index.html";
}

function logout() {
  localStorage.clear();
  window.location.href = "index.html";
}

let agendamentos = JSON.parse(localStorage.getItem("agenda")) || [];
let diaSelecionado = null;
let horarioSelecionado = "";

// PREÇOS
const precos = {
  "Corte": 30,
  "Barba": 20,
  "Sobrancelha": 15,
  "Corte + Barba": 45,
  "Completo": 60
};

// HORÁRIOS
const horariosPadrao = ["08:00","09:00","10:00","11:00","13:00","14:00","15:00","16:00","17:00"];

function salvar() {
  localStorage.setItem("agenda", JSON.stringify(agendamentos));
}

// MOSTRAR/ESCONDER FATURAMENTO
function controlarFaturamento() {
  const tipo = localStorage.getItem("auth");
  const card = document.getElementById("cardFaturamento");

  if (!card) return;

  card.style.display = tipo === "admin" ? "block" : "none";
}

// TOAST
function mostrarToast() {
  const t = document.getElementById("toast");
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// HORÁRIOS GRID
function carregarHorarios() {
  const data = document.getElementById("data").value;
  const profissional = document.getElementById("profissional").value;
  const container = document.getElementById("horarios");

  if (!data || !profissional) return;

  container.innerHTML = "";
  horarioSelecionado = "";

  const ocupados = agendamentos
    .filter(a => a.data === data && a.profissional === profissional)
    .map(a => a.hora);

  horariosPadrao.forEach(h => {
    const div = document.createElement("div");
    div.className = "horario";
    div.innerText = h;

    if (ocupados.includes(h)) {
      div.classList.add("ocupado");
    } else {
      div.onclick = () => {
        document.querySelectorAll(".horario").forEach(el => el.classList.remove("selecionado"));
        div.classList.add("selecionado");
        horarioSelecionado = h;
      };
    }

    container.appendChild(div);
  });
}

// AGENDAR
function agendar() {
  const btn = document.getElementById("btnAgendar");
  btn.classList.add("loading");
  btn.innerText = "Agendando...";

  setTimeout(() => {

    const tipo = localStorage.getItem("auth");

    const nome = tipo === "cliente"
      ? localStorage.getItem("clienteNome")
      : document.getElementById("nome").value;

    const servico = document.getElementById("servico").value;
    const profissional = document.getElementById("profissional").value;
    const data = document.getElementById("data").value;
    const hora = horarioSelecionado;

    if (!nome || !servico || !profissional || !data || !hora) {
      alert("Preencha tudo");
      resetBtn(btn);
      return;
    }

    const existe = agendamentos.find(a =>
      a.data === data &&
      a.hora === hora &&
      a.profissional === profissional
    );

    if (existe) {
      alert("Horário ocupado");
      resetBtn(btn);
      return;
    }

    agendamentos.push({ nome, servico, profissional, data, hora, preco: precos[servico] });

    salvar();
    mostrarToast();

    gerarCalendario();
    carregarHorarios();
    render();

    resetBtn(btn);

  }, 800);
}

function resetBtn(btn) {
  btn.classList.remove("loading");
  btn.innerText = "Agendar";
}

// FATURAMENTO
function calcularFaturamento() {
  if (localStorage.getItem("auth") !== "admin") return;

  const total = agendamentos.reduce((s, a) => s + a.preco, 0);
  document.getElementById("faturamentoTotal").innerText = "R$ " + total;
}

// RENDER
function render() {
  const lista = document.getElementById("lista");
  lista.innerHTML = "";

  const tipo = localStorage.getItem("auth");

  let dados = [...agendamentos];

  if (tipo === "cliente") {
    const nome = localStorage.getItem("clienteNome");
    dados = dados.filter(a => a.nome === nome);
  }

  if (diaSelecionado) {
    dados = dados.filter(a => a.data === diaSelecionado);
  }

  dados.forEach((a, i) => {
    const li = document.createElement("li");

    li.innerHTML = `
      <strong>${a.nome}</strong> - ${a.servico}<br>
      👤 ${a.profissional}<br>
      ${a.data} às ${a.hora}<br>
      💰 R$ ${a.preco}
      ${tipo === "admin" ? `<button onclick="remover(${i})">Cancelar</button>` : ""}
    `;

    lista.appendChild(li);
  });

  calcularFaturamento();
}

function remover(i) {
  agendamentos.splice(i, 1);
  salvar();
  render();
}

// CALENDÁRIO
function gerarCalendario() {
  const dias = document.getElementById("dias");
  const mes = document.getElementById("mes");

  const hoje = new Date();
  const ano = hoje.getFullYear();
  const m = hoje.getMonth();
  const total = new Date(ano, m + 1, 0).getDate();

  mes.innerText = hoje.toLocaleString("pt-br", { month: "long", year: "numeric" });
  dias.innerHTML = "";

  for (let i = 1; i <= total; i++) {
    const data = `${ano}-${String(m+1).padStart(2,"0")}-${String(i).padStart(2,"0")}`;
    const ocupado = agendamentos.some(a => a.data === data);

    dias.innerHTML += `<div class="dia ${ocupado ? "ocupado" : ""}" onclick="selecionarDia('${data}')">${i}</div>`;
  }
}

function selecionarDia(d) {
  diaSelecionado = d;
  document.getElementById("data").value = d;
  carregarHorarios();
  render();
}

// EVENTOS
document.addEventListener("change", e => {
  if (e.target.id === "data" || e.target.id === "profissional") carregarHorarios();

  if (e.target.id === "servico") {
    const valor = precos[e.target.value];
    document.getElementById("precoServico").innerText =
      valor ? "Preço: R$ " + valor : "";
  }
});

// INIT
controlarFaturamento();
gerarCalendario();
render();