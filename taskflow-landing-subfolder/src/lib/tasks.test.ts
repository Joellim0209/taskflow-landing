import test from "node:test";
import assert from "node:assert/strict";
import {
  SEED_TASKS,
  STORAGE_KEY,
  addTask,
  deleteTask,
  filterTasks,
  getTaskCounts,
  loadTasks,
  saveTasks,
  toggleTask,
  updateTask,
} from "./tasks.ts";

test("CRUD operations trim input and reject blank titles", () => {
  const afterBlank = addTask([], "   ", "ignored");
  assert.equal(afterBlank.length, 0);

  const afterAdd = addTask([], "  Ship prototype  ", "  Test at 375px  ");
  assert.equal(afterAdd.length, 1);
  assert.equal(afterAdd[0].title, "Ship prototype");
  assert.equal(afterAdd[0].description, "Test at 375px");
  assert.equal(afterAdd[0].completed, false);

  const id = afterAdd[0].id;
  const afterBlankEdit = updateTask(afterAdd, id, { title: "   " });
  assert.equal(afterBlankEdit[0].title, "Ship prototype");

  const afterEdit = updateTask(afterAdd, id, {
    title: "  Ship TaskFlow  ",
    description: "",
  });
  assert.equal(afterEdit[0].title, "Ship TaskFlow");
  assert.equal(afterEdit[0].description, "");

  const afterToggle = toggleTask(afterEdit, id);
  assert.equal(afterToggle[0].completed, true);

  const afterDelete = deleteTask(afterToggle, id);
  assert.equal(afterDelete.length, 0);
});

test("filterTasks and getTaskCounts match All / Active / Completed", () => {
  const counts = getTaskCounts(SEED_TASKS);
  assert.deepEqual(counts, { all: 4, active: 3, completed: 1 });
  assert.equal(filterTasks(SEED_TASKS, "all").length, 4);
  assert.equal(filterTasks(SEED_TASKS, "active").length, 3);
  assert.equal(filterTasks(SEED_TASKS, "completed").length, 1);
});

test("loadTasks and saveTasks handle first visit, empty state, and corrupt data", () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  // First visit seeds default tasks
  assert.equal(loadTasks(mockStorage).length, SEED_TASKS.length);

  // Saving an empty list persists [] instead of re-seeding
  assert.equal(saveTasks([], mockStorage), true);
  assert.deepEqual(loadTasks(mockStorage), []);

  // Corrupt JSON falls back safely to seed tasks
  store.set(STORAGE_KEY, "{not valid json");
  assert.equal(loadTasks(mockStorage).length, SEED_TASKS.length);

  // Storage write error returns false without throwing
  const failingStorage = {
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };
  assert.equal(saveTasks(SEED_TASKS, failingStorage), false);
});
