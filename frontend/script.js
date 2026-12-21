
const API_URL = "http://127.0.0.1:5000";

// Получение элементов страницы
const filePathInput = document.getElementById("filePath");
const addFileButton = document.getElementById("addFileButton");
const checkButton = document.getElementById("checkButton");

const addMessage = document.getElementById("addMessage");
const filesContainer = document.getElementById("filesContainer");
const historyContainer = document.getElementById("historyContainer");


// Преобразование статуса в понятный текст
function getStatusText(status) {
    const statuses = {
        unchanged: "Без изменений",
        modified: "Изменён",
        deleted: "Удалён",
        error: "Ошибка"
    };

    return statuses[status] || status;
}


// Создание HTML-метки статуса
function createStatusBadge(status) {
    const badge = document.createElement("span");

    badge.className = `status status-${status}`;
    badge.textContent = getStatusText(status);

    return badge;
}


// Загрузка списка отслеживаемых файлов
async function loadFiles() {
    try {
        const response = await fetch(`${API_URL}/files`);

        if (!response.ok) {
            throw new Error("Не удалось загрузить список файлов");
        }

        const data = await response.json();

        if (data.files.length === 0) {
            filesContainer.innerHTML =
                '<p class="empty-message">Нет отслеживаемых файлов.</p>';
            return;
        }

        const wrapper = document.createElement("div");
        wrapper.className = "table-wrapper";

        const table = document.createElement("table");

        table.innerHTML = `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Путь</th>
                    <th>SHA-256</th>
                    <th>Действие</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");

        data.files.forEach(file => {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = file.id;

            const pathCell = document.createElement("td");
            pathCell.textContent = file.path;

            const hashCell = document.createElement("td");
            hashCell.textContent = file.sha256;

            const actionCell = document.createElement("td");

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-button";
            deleteButton.textContent = "Удалить";

            deleteButton.addEventListener("click", () => {
                removeFile(file.id);
            });

            actionCell.appendChild(deleteButton);

            row.append(idCell, pathCell, hashCell, actionCell);
            tbody.appendChild(row);
        });

        wrapper.appendChild(table);

        filesContainer.replaceChildren(wrapper);

    } catch (error) {
        filesContainer.textContent =
            "Ошибка загрузки файлов: " + error.message;
    }
}


// Добавление файла в мониторинг
async function addFile() {
    const path = filePathInput.value.trim();

    if (!path) {
        addMessage.textContent = "Введите путь к файлу.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/monitor`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ path })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Не удалось добавить файл");
        }

        addMessage.textContent = "Файл успешно добавлен!";
        addMessage.style.color = "#86efac";

        filePathInput.value = "";

        await loadFiles();
        await loadHistory();

    } catch (error) {
        addMessage.textContent = error.message;
        addMessage.style.color = "#fca5a5";
    }
}


// Проверка целостности всех файлов
async function checkFiles() {
    checkButton.disabled = true;
    checkButton.textContent = "Проверка...";

    try {
        const response = await fetch(`${API_URL}/check`);

        if (!response.ok) {
            throw new Error("Ошибка проверки файлов");
        }

        const data = await response.json();

        await loadFiles();
        await loadHistory();

        if (data.checked_files === 0) {
            addMessage.textContent = "Нет файлов для проверки.";
        } else {
            addMessage.textContent =
                `Проверено файлов: ${data.checked_files}`;
        }

        addMessage.style.color = "#86efac";

    } catch (error) {
        addMessage.textContent = error.message;
        addMessage.style.color = "#fca5a5";

    } finally {
        checkButton.disabled = false;
        checkButton.textContent = "Проверить все файлы";
    }
}


// Удаление файла из мониторинга
async function removeFile(fileId) {
    if (!confirm("Удалить файл из списка мониторинга?")) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/unmonitor/${fileId}`,
            { method: "DELETE" }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Ошибка удаления");
        }

        await loadFiles();
        await loadHistory();

    } catch (error) {
        alert(error.message);
    }
}


// Загрузка истории проверок
async function loadHistory() {
    try {
        const response = await fetch(`${API_URL}/history`);

        if (!response.ok) {
            throw new Error("Не удалось загрузить историю");
        }

        const data = await response.json();

        if (data.history.length === 0) {
            historyContainer.innerHTML =
                '<p class="empty-message">История проверок пока пуста.</p>';
            return;
        }

        const wrapper = document.createElement("div");
        wrapper.className = "table-wrapper";

        const table = document.createElement("table");

        table.innerHTML = `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Файл</th>
                    <th>Результат</th>
                    <th>Дата проверки</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");

        data.history.forEach(record => {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = record.id;

            const pathCell = document.createElement("td");
            pathCell.textContent = record.path;

            const statusCell = document.createElement("td");
            statusCell.appendChild(createStatusBadge(record.status));

            const dateCell = document.createElement("td");
            dateCell.textContent = record.checked_at;

            row.append(idCell, pathCell, statusCell, dateCell);
            tbody.appendChild(row);
        });

        wrapper.appendChild(table);

        historyContainer.replaceChildren(wrapper);

    } catch (error) {
        historyContainer.textContent =
            "Ошибка загрузки истории: " + error.message;
    }
}


// Подключение обработчиков кнопок
addFileButton.addEventListener("click", addFile);
checkButton.addEventListener("click", checkFiles);


// Первоначальная загрузка данных
loadFiles();
loadHistory();
