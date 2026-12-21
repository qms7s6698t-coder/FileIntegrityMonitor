
const API_URL = "http://127.0.0.1:5000";

// Элементы управления файлами
const filePathInput = document.getElementById("filePath");
const addFileButton = document.getElementById("addFileButton");
const checkButton = document.getElementById("checkButton");

const addMessage = document.getElementById("addMessage");
const filesContainer = document.getElementById("filesContainer");

// Элементы управления папками
const directoryPathInput = document.getElementById("directoryPath");
const addDirectoryButton = document.getElementById("addDirectoryButton");
const checkDirectoriesButton = document.getElementById("checkDirectoriesButton");

const directoryMessage = document.getElementById("directoryMessage");
const directoriesContainer = document.getElementById("directoriesContainer");

// История проверок
const historyContainer = document.getElementById("historyContainer");


// Преобразование статуса в понятный текст
function getStatusText(status) {
    const statuses = {
        unchanged: "Без изменений",
        modified: "Изменён",
        deleted: "Удалён",
        new: "Новый файл",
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
            throw new Error(
                data.error || data.message || "Не удалось добавить файл"
            );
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


// Проверка целостности отдельных файлов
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


// Загрузка списка отслеживаемых папок
async function loadDirectories() {
    try {
        const response = await fetch(`${API_URL}/directories`);

        if (!response.ok) {
            throw new Error("Не удалось загрузить список папок");
        }

        const data = await response.json();

        if (data.directories.length === 0) {
            directoriesContainer.innerHTML =
                '<p class="empty-message">Нет отслеживаемых папок.</p>';
            return;
        }

        const wrapper = document.createElement("div");
        wrapper.className = "table-wrapper";

        const table = document.createElement("table");

        table.innerHTML = `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Путь к папке</th>
                    <th>Дата добавления</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");

        data.directories.forEach(directory => {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = directory.id;

            const pathCell = document.createElement("td");
            pathCell.textContent = directory.path;

            const dateCell = document.createElement("td");
            dateCell.textContent = directory.created_at;

            row.append(idCell, pathCell, dateCell);
            tbody.appendChild(row);
        });

        wrapper.appendChild(table);
        directoriesContainer.replaceChildren(wrapper);

    } catch (error) {
        directoriesContainer.textContent =
            "Ошибка загрузки папок: " + error.message;
    }
}


// Добавление папки в мониторинг
async function addDirectory() {
    const path = directoryPathInput.value.trim();

    if (!path) {
        directoryMessage.textContent = "Введите путь к папке.";
        directoryMessage.style.color = "#fca5a5";
        return;
    }

    addDirectoryButton.disabled = true;

    try {
        const response = await fetch(`${API_URL}/monitor_directory`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ path })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || data.message || "Не удалось добавить папку"
            );
        }

        directoryMessage.textContent =
            `Папка добавлена! Найдено файлов: ${data.files_count}`;

        directoryMessage.style.color = "#86efac";

        directoryPathInput.value = "";

        await loadDirectories();
        await loadHistory();

    } catch (error) {
        directoryMessage.textContent = error.message;
        directoryMessage.style.color = "#fca5a5";

    } finally {
        addDirectoryButton.disabled = false;
    }
}


// Проверка содержимого отслеживаемых папок
async function checkDirectories() {
    checkDirectoriesButton.disabled = true;
    checkDirectoriesButton.textContent = "Проверка...";

    try {
        const response = await fetch(`${API_URL}/check_directories`);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || data.message || "Ошибка проверки папок"
            );
        }

        await loadDirectories();
        await loadHistory();

        const results = data.results || [];

        const counts = {
            new: 0,
            modified: 0,
            deleted: 0,
            unchanged: 0,
            error: 0
        };

        results.forEach(result => {
            if (counts[result.status] !== undefined) {
                counts[result.status]++;
            }
        });

        directoryMessage.textContent =
            `Проверка завершена. ` +
            `Новых: ${counts.new}; ` +
            `изменённых: ${counts.modified}; ` +
            `удалённых: ${counts.deleted}; ` +
            `без изменений: ${counts.unchanged}.`;

        directoryMessage.style.color = "#86efac";

    } catch (error) {
        directoryMessage.textContent = error.message;
        directoryMessage.style.color = "#fca5a5";

    } finally {
        checkDirectoriesButton.disabled = false;
        checkDirectoriesButton.textContent =
            "Проверить содержимое папок";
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

addDirectoryButton.addEventListener("click", addDirectory);
checkDirectoriesButton.addEventListener("click", checkDirectories);


// Первоначальная загрузка данных
loadFiles();
loadDirectories();
loadHistory();
