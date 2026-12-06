
const table = document.getElementById("periodicTable");
const searchInput = document.getElementById("search");
const categoryFilter = document.getElementById("categoryFilter");
const favoritesButton = document.getElementById("favoritesButton");
const details = document.getElementById("details");

let elements = [];
let selectedElement = null;
let showingFavorites = false;

const STORAGE_KEY = "chemdata-favorites";

function loadFavorites() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

        return Array.isArray(saved)
            ? saved.filter(Number.isInteger)
            : [];
    } catch (error) {
        console.error("Erro ao carregar favoritos:", error);
        return [];
    }
}

let favorites = loadFavorites();

const categoryClasses = {
    "Alkali metal": "alkali",
    "Alkaline earth metal": "alkaline",
    "Transition metal": "transition",
    "Post-transition metal": "post-transition",
    "Metalloid": "metalloid",
    "Nonmetal": "nonmetal",
    "Halogen": "halogen",
    "Noble gas": "noble",
    "Lanthanide": "lanthanide",
    "Actinide": "actinide"
};

const categoryNames = {
    "Alkali metal": "Metal alcalino",
    "Alkaline earth metal": "Metal alcalino-terroso",
    "Transition metal": "Metal de transição",
    "Post-transition metal": "Metal pós-transição",
    "Metalloid": "Semimetal",
    "Nonmetal": "Não metal",
    "Halogen": "Halogênio",
    "Noble gas": "Gás nobre",
    "Lanthanide": "Lantanídeo",
    "Actinide": "Actinídeo"
};

const stateNames = {
    Gas: "Gasoso",
    Liquid: "Líquido",
    Solid: "Sólido",
    Unknown: "Desconhecido"
};


async function loadElements() {
    try {
        const response = await fetch("data/elements.json");

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length !== 118) {
            throw new Error("A base de dados precisa conter 118 elementos.");
        }

        elements = data;

        renderTable();

    } catch (error) {
        console.error("Erro ao carregar elementos:", error);

        table.innerHTML = `
            <p class="loading">
                Não foi possível carregar os elementos.
                Confira o arquivo JSON e execute pelo Live Server.
            </p>
        `;
    }
}

function matchesFilters(element) {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    const matchesSearch =
        element.name.toLowerCase().includes(search) ||
        element.symbol.toLowerCase().includes(search) ||
        String(element.number).includes(search);

    const matchesCategory =
        category === "all" ||
        element.category === category;

    const matchesFavorites =
        !showingFavorites ||
        favorites.includes(element.number);

    return matchesSearch && matchesCategory && matchesFavorites;
}

// Cria um cartão para cada elemento
function createElementCard(element) {
    const card = document.createElement("button");

    card.type = "button";
    card.className = "element";

    const categoryClass =
        categoryClasses[element.category] || "transition";

    card.classList.add(categoryClass);

    // Mantém a posição original na tabela periódica
    card.style.gridColumn = element.xpos;
    card.style.gridRow = element.ypos;

    if (
        selectedElement &&
        selectedElement.number === element.number
    ) {
        card.classList.add("selected");
    }

    const number = document.createElement("span");
    number.className = "number";
    number.textContent = element.number;

    const symbol = document.createElement("span");
    symbol.className = "symbol";
    symbol.textContent = element.symbol;

    const name = document.createElement("span");
    name.className = "name";
    name.textContent = element.name;

    card.append(number, symbol, name);

    if (favorites.includes(element.number)) {
        const mark = document.createElement("span");

        mark.className = "favorite-mark";
        mark.textContent = "★";
        mark.setAttribute("aria-label", "Favorito");

        card.appendChild(mark);
    }

    card.setAttribute(
        "aria-label",
        `${element.name}, número atômico ${element.number}`
    );

    card.addEventListener("click", () => {
        showDetails(element);
    });

    return card;
}

// Renderiza a tabela sem alterar as posições dos elementos
function renderTable() {
    table.innerHTML = "";

    elements
        .filter(matchesFilters)
        .forEach(element => {
            const card = createElementCard(element);
            table.appendChild(card);
        });

    if (table.children.length === 0) {
        const message = document.createElement("p");

        message.className = "loading";
        message.textContent = "Nenhum elemento encontrado.";

        table.appendChild(message);
    }
}

// Mostra as informações do elemento selecionado
function showDetails(element) {
    selectedElement = element;

    renderTable();

    details.innerHTML = "";

    const title = document.createElement("h2");
    title.textContent = `${element.name} (${element.symbol})`;

    const description = document.createElement("p");
    description.textContent =
        "Consulte as propriedades básicas deste elemento químico.";

    const grid = document.createElement("div");
    grid.className = "details-grid";

    const information = [
        ["Número atômico", element.number],
        ["Massa atômica", element.mass],
        ["Família", categoryNames[element.category] || element.category],
        ["Período", element.period],
        ["Grupo", element.group ?? "Não definido"],
        ["Estado físico", stateNames[element.state] || element.state]
    ];

    information.forEach(([label, value]) => {
        const item = document.createElement("div");
        item.className = "detail-item";

        const labelElement = document.createElement("span");
        labelElement.textContent = label;

        const valueElement = document.createElement("strong");
        valueElement.textContent = value;

        item.append(labelElement, valueElement);
        grid.appendChild(item);
    });

    const favoriteAction = document.createElement("button");

    favoriteAction.className = "favorite-action";
    favoriteAction.textContent = favorites.includes(element.number)
        ? "Remover dos favoritos"
        : "Adicionar aos favoritos";

    favoriteAction.addEventListener("click", toggleFavorite);

    details.append(title, description, grid, favoriteAction);
}

// Adiciona ou remove um elemento dos favoritos
function toggleFavorite() {
    if (!selectedElement) return;

    const number = selectedElement.number;

    if (favorites.includes(number)) {
        favorites = favorites.filter(item => item !== number);
    } else {
        favorites.push(number);
    }

    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(favorites)
        );
    } catch (error) {
        console.error("Não foi possível salvar os favoritos:", error);
    }

    showDetails(selectedElement);
}

// Pesquisa em tempo real
searchInput.addEventListener("input", renderTable);

// Filtro por família química
categoryFilter.addEventListener("change", renderTable);

// Alterna entre todos os elementos e favoritos
favoritesButton.addEventListener("click", () => {
    showingFavorites = !showingFavorites;

    favoritesButton.textContent = showingFavorites
        ? "Mostrar todos"
        : "Mostrar favoritos";

    renderTable();
});

// Inicializa a aplicação
loadElements();
