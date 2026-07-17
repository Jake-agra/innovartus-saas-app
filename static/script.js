const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const messageBox = document.getElementById("message-box");
const refreshButton = document.getElementById("refresh-button");

const totalTasksElement = document.getElementById("total-tasks");
const completedTasksElement =
    document.getElementById("completed-tasks");
const pendingTasksElement =
    document.getElementById("pending-tasks");
const taskSummaryElement =
    document.getElementById("task-summary");

const mobileMenuButton =
    document.getElementById("mobile-menu-button");
const mobileNavigation =
    document.getElementById("mobile-navigation");

let tasks = [];


document.addEventListener("DOMContentLoaded", () => {
    if (window.lucide) {
        lucide.createIcons();
    }

    document.getElementById("current-year").textContent =
        new Date().getFullYear();

    loadTasks();
});


mobileMenuButton.addEventListener("click", () => {
    mobileNavigation.classList.toggle("open");
});


document
    .querySelectorAll(".mobile-navigation a")
    .forEach((link) => {
        link.addEventListener("click", () => {
            mobileNavigation.classList.remove("open");
        });
    });


taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (!title) {
        showMessage("Please enter a task title.", "error");
        return;
    }

    const submitButton =
        taskForm.querySelector("button[type='submit']");

    submitButton.disabled = true;
    submitButton.innerHTML =
        "Adding...";

    try {
        const response = await fetch("/api/tasks", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ title }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to create task."
            );
        }

        taskInput.value = "";
        showMessage("Task added successfully.", "success");

        await loadTasks();
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = `
            Add Task
            <i data-lucide="arrow-right"></i>
        `;

        if (window.lucide) {
            lucide.createIcons();
        }
    }
});


refreshButton.addEventListener("click", async () => {
    refreshButton.classList.add("loading");

    await loadTasks();

    setTimeout(() => {
        refreshButton.classList.remove("loading");
    }, 500);
});


async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Unable to retrieve tasks.");
        }

        tasks = await response.json();

        renderTasks();
        updateStatistics();
    } catch (error) {
        showMessage(error.message, "error");
    }
}


function renderTasks() {
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        emptyState.classList.add("visible");
        return;
    }

    emptyState.classList.remove("visible");

    tasks.forEach((task) => {
        const taskElement = document.createElement("article");

        taskElement.className =
            `task-item ${task.completed ? "completed" : ""}`;

        taskElement.innerHTML = `
            <button
                class="task-complete-button"
                type="button"
                aria-label="Change task status"
            >
                <i data-lucide="check"></i>
            </button>

            <div class="task-information">
                <strong>${escapeHtml(task.title)}</strong>

                <span>
                    Created ${formatTaskDate(task.created_at)}
                </span>
            </div>

            <div class="task-actions">
                <button
                    class="edit-task-button"
                    type="button"
                    aria-label="Edit task"
                >
                    <i data-lucide="pencil"></i>
                </button>

                <button
                    class="delete-task-button"
                    type="button"
                    aria-label="Delete task"
                >
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;

        const completeButton =
            taskElement.querySelector(
                ".task-complete-button"
            );

        const editButton =
            taskElement.querySelector(
                ".edit-task-button"
            );

        const deleteButton =
            taskElement.querySelector(
                ".delete-task-button"
            );

        completeButton.addEventListener("click", () => {
            updateTask(task.id, {
                completed: !task.completed,
            });
        });

        editButton.addEventListener("click", () => {
            editTask(task);
        });

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        taskList.appendChild(taskElement);
    });

    if (window.lucide) {
        lucide.createIcons();
    }
}


async function updateTask(taskId, updateData) {
    try {
        const response = await fetch(
            `/api/tasks/${taskId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updateData),
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to update task."
            );
        }

        showMessage(
            "Task updated successfully.",
            "success"
        );

        await loadTasks();
    } catch (error) {
        showMessage(error.message, "error");
    }
}


function editTask(task) {
    const updatedTitle = window.prompt(
        "Edit your task:",
        task.title
    );

    if (updatedTitle === null) {
        return;
    }

    const cleanedTitle = updatedTitle.trim();

    if (!cleanedTitle) {
        showMessage(
            "Task title cannot be empty.",
            "error"
        );
        return;
    }

    updateTask(task.id, {
        title: cleanedTitle,
    });
}


async function deleteTask(taskId) {
    const shouldDelete = window.confirm(
        "Are you sure you want to delete this task?"
    );

    if (!shouldDelete) {
        return;
    }

    try {
        const response = await fetch(
            `/api/tasks/${taskId}`,
            {
                method: "DELETE",
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to delete task."
            );
        }

        showMessage(
            "Task deleted successfully.",
            "success"
        );

        await loadTasks();
    } catch (error) {
        showMessage(error.message, "error");
    }
}


function updateStatistics() {
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        (task) => task.completed
    ).length;

    const pendingTasks =
        totalTasks - completedTasks;

    totalTasksElement.textContent = totalTasks;
    completedTasksElement.textContent = completedTasks;
    pendingTasksElement.textContent = pendingTasks;

    taskSummaryElement.textContent =
        totalTasks === 0
            ? "No tasks added yet"
            : `${completedTasks} of ${totalTasks} tasks completed`;

    const previewTotal =
        document.getElementById("preview-total");

    const previewCompleted =
        document.getElementById("preview-completed");

    const previewPending =
        document.getElementById("preview-pending");

    if (previewTotal) {
        previewTotal.textContent = totalTasks;
    }

    if (previewCompleted) {
        previewCompleted.textContent =
            completedTasks;
    }

    if (previewPending) {
        previewPending.textContent =
            pendingTasks;
    }
}


function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className =
        `message-box ${type}`;

    setTimeout(() => {
        messageBox.className = "message-box";
        messageBox.textContent = "";
    }, 3500);
}


function formatTaskDate(dateString) {
    if (!dateString) {
        return "recently";
    }

    const date = new Date(
        dateString.replace(" ", "T") + "Z"
    );

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return new Intl.DateTimeFormat(
        "en",
        {
            month: "short",
            day: "numeric",
            year: "numeric",
        }
    ).format(date);
}


function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}