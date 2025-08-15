// API модуль для работы с бэкендом
class ApiService {
  constructor() {
    this.baseUrl = "http://localhost:3000";
  }

  async getUsers(searchTerm = "") {
    try {
      const url = searchTerm
        ? `${this.baseUrl}?term=${encodeURIComponent(searchTerm)}`
        : this.baseUrl;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();


      if (result.success && result.data) {
        return result.data;
      } else if (Array.isArray(result)) {
        return result;
      } else {
        throw new Error("Неверный формат ответа сервера");
      }
    } catch (error) {
      console.error("Ошибка при получении пользователей:", error);
      throw error;
    }
  }
}

// Главный класс приложения
export class UserListApp {
  constructor() {


    this.apiService = new ApiService();
    this.currentSearchTerm = "";
    this.searchTimeout = null;
    this.users = [];

    // Ждем полной загрузки DOM
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        this.init();
      });
    } else {
      this.init();
    }
  }

  init() {
    console.log("Инициализация элементов...");
    this.initElements();
    this.setupEventListeners();
    this.initialize();
  }

  initElements() {
    this.searchInput = document.getElementById("searchInput");
    this.userGrid = document.getElementById("userGrid");
    this.loadingSpinner = document.getElementById("loadingSpinner");
    this.noResults = document.getElementById("noResults");
    this.userModal = document.getElementById("userModal");
    this.modalClose = document.getElementById("modalClose");
    this.modalBody = document.getElementById("modalBody");
    this.searchBtn = document.getElementById("searchBtn");

    console.log("Элементы найдены:", {
      searchInput: !!this.searchInput,
      userGrid: !!this.userGrid,
      userModal: !!this.userModal,
      modalClose: !!this.modalClose,
    });

    // Проверяем, что все элементы найдены
    const requiredElements = [
      "searchInput",
      "userGrid",
      "loadingSpinner",
      "noResults",
      "userModal",
      "modalClose",
      "modalBody",
    ];

    for (const elementName of requiredElements) {
      if (!this[elementName]) {
        console.error(`Элемент ${elementName} не найден!`);
      }
    }
  }

  setupEventListeners() {
    console.log("Настройка обработчиков событий...");

    // Поиск с задержкой
    if (this.searchInput) {
      this.searchInput.addEventListener("input", (e) => {
        console.log("Поиск:", e.target.value);
        this.handleSearch(e);
      });
    }

    // Поиск по кнопке
    if (this.searchBtn) {
      this.searchBtn.addEventListener("click", (e) => {
        console.log("Клик по кнопке поиска");
        e.preventDefault();
        this.performSearch();
      });
    }

    // Enter в поиске
    if (this.searchInput) {
      this.searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          console.log("Enter в поиске");
          e.preventDefault();
          this.performSearch();
        }
      });
    }

    // Закрытие модального окна по кнопке
    if (this.modalClose) {
      this.modalClose.addEventListener("click", (e) => {
        console.log("Клик по кнопке закрытия модалки");
        e.preventDefault();
        e.stopPropagation();
        this.closeModal();
      });
    }

    // Закрытие по клику на overlay
    if (this.userModal) {
      this.userModal.addEventListener("click", (e) => {
        console.log("Клик по модалке, target:", e.target.className);
        if (
          e.target.classList.contains("modal-overlay") ||
          e.target === this.userModal
        ) {
          console.log("Закрываем модалку по overlay");
          this.closeModal();
        }
      });
    }

    // Закрытие по ESC - глобальный обработчик
    document.addEventListener("keydown", (e) => {
      console.log("Нажата клавиша:", e.key);
      if (e.key === "Escape") {
        console.log(
          "Escape нажат, модалка видна:",
          this.userModal && this.userModal.style.display !== "none"
        );
        if (this.userModal && this.userModal.style.display !== "none") {
          console.log("Закрываем модалку по Escape");
          this.closeModal();
        }
      }
    });

    console.log("Обработчики событий настроены");
  }

  async initialize() {
    console.log("Загружаем пользователей...");
    await this.loadUsers();
  }

  handleSearch(e) {
    clearTimeout(this.searchTimeout);
    const searchTerm = e.target.value.trim();

    // Задержка для оптимизации количества запросов
    this.searchTimeout = setTimeout(() => {
      if (searchTerm !== this.currentSearchTerm) {
        this.currentSearchTerm = searchTerm;
        this.loadUsers(searchTerm);
      }
    }, 300);
  }

  performSearch() {
    const searchTerm = this.searchInput.value.trim();
    console.log("Выполняем поиск по:", searchTerm);
    if (searchTerm !== this.currentSearchTerm) {
      this.currentSearchTerm = searchTerm;
      this.loadUsers(searchTerm);
    }
  }

  async loadUsers(searchTerm = "") {
    try {
      console.log("Загружаем пользователей с термином:", searchTerm);
      this.showLoading(true);
      this.hideNoResults();

      const users = await this.apiService.getUsers(searchTerm);
      this.users = users;

      this.showLoading(false);
      this.renderUsers(users);
    } catch (error) {
      console.error("Ошибка загрузки пользователей:", error);
      this.showLoading(false);
      this.showError(
        "Ошибка загрузки данных. Проверьте подключение к серверу."
      );
    }
  }

  renderUsers(users) {
    if (!this.userGrid) {
      console.error("userGrid не найден!");
      return;
    }

    this.userGrid.innerHTML = "";

    if (users.length === 0) {
      this.showNoResults();
      return;
    }

    users.forEach((user) => {
      const userCard = this.createUserCard(user);
      this.userGrid.appendChild(userCard);
    });

    console.log(`Отрендерено ${users.length} пользователей`);
  }

  createUserCard(user) {
    const card = document.createElement("div");
    card.className = "user-card";

    // Используем стрелочную функцию для сохранения контекста
    card.addEventListener("click", (e) => {
      console.log("Клик по карточке пользователя:", user.name);
      this.openModal(user);
    });

    card.innerHTML = `
            <div class="user-name">${user.name}</div>
            <div class="user-contact">
                <svg class="contact-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                </svg>
                ${user.phone || "Не указан"}
            </div>
            <div class="user-contact">
                <svg class="contact-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                          d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                ${user.email || "Не указан"}
            </div>
        `;

    return card;
  }

  openModal(user) {
    console.log("Открываем модалку для пользователя:", user.name);

    if (!this.modalBody || !this.userModal) {
      console.error("Элементы модалки не найдены!");
      return;
    }

    this.modalBody.innerHTML = `
            <div class="modal-title">${user.name}</div>
            <div class="modal-info">
                <div class="info-row">
                    <div class="info-label">Телефон:</div>
                    <div class="info-value">${user.phone || "Не указан"}</div>
                </div>
                <div class="info-row">
                    <div class="info-label">Почта:</div>
                    <div class="info-value">${user.email || "Не указан"}</div>
                </div>
                ${
                  user.hireDate
                    ? `
                    <div class="info-row">
                        <div class="info-label">Дата приема:</div>
                        <div class="info-value">${user.hireDate}</div>
                    </div>
                `
                    : ""
                }
                ${
                  user.position
                    ? `
                    <div class="info-row">
                        <div class="info-label">Должность:</div>
                        <div class="info-value">${user.position}</div>
                    </div>
                `
                    : ""
                }
                ${
                  user.department
                    ? `
                    <div class="info-row">
                        <div class="info-label">Подразделение:</div>
                        <div class="info-value">${user.department}</div>
                    </div>
                `
                    : ""
                }
                ${
                  user.additionalInfo
                    ? `
                    <div class="info-row">
                        <div class="info-label">Дополнительная информация:</div>
                        <div class="info-value">${user.additionalInfo}</div>
                    </div>
                `
                    : ""
                }
            </div>
        `;

    this.userModal.style.display = "flex";
    document.body.style.overflow = "hidden";

    console.log("Модалка открыта");
  }

  closeModal() {
    console.log("Закрываем модалку");

    if (!this.userModal) {
      console.error("userModal не найден!");
      return;
    }

    this.userModal.style.display = "none";
    document.body.style.overflow = "auto";

    console.log("Модалка закрыта");
  }

  showLoading(show) {
    if (this.loadingSpinner && this.userGrid) {
      this.loadingSpinner.style.display = show ? "block" : "none";
      this.userGrid.style.display = show ? "none" : "grid";
    }
  }

  showNoResults() {
    if (this.noResults) {
      this.noResults.style.display = "block";
    }
  }

  hideNoResults() {
    if (this.noResults) {
      this.noResults.style.display = "none";
    }
  }

  showError(message) {
    if (this.userGrid) {
      this.userGrid.innerHTML = `
                <div class="error-message">
                    ${message}
                </div>
            `;
    }
  }
}
