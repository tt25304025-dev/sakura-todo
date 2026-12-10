# User Guide

This guide explains how to use Sakura Todo. The app runs entirely in your browser: your tasks and settings are saved in that browser's local storage, and no account is needed.

Open the app at <https://todo.rttthushan.workers.dev>.

## 1. The dashboard

The main screen has four areas:

| Area             | Purpose                                                                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Top bar**      | App name, the Tasks / Analytics / Settings navigation, the theme switch (sun and moon), and the profile button, which opens Settings.         |
| **Left sidebar** | Filters for your tasks: My Tasks, Today, Upcoming, and Completed, each with a count. Below them, the priority filters: Low, Medium, and High. |
| **Centre**       | The greeting, summary cards (Total, Active, Completed, Progress), the add-task bar, and your task list.                                       |
| **Right panel**  | The overall progress ring, a seven-day productivity strip, and "Today's Focus", which lists your next three open tasks by due date.           |

On narrow screens the panels stack into a single column.

## 2. Adding a task

1. Click the **What needs to be done?** field.
2. Type the task. Spaces are tidied up automatically, and text beyond 200 characters is not accepted.
3. Optionally choose a **due date** and a **priority**. The priority starts at your default from Settings (Medium unless you changed it).
4. Press **Enter** or click **Add Task**.

Blank input is ignored. New tasks appear at the top of the list.

## 3. Working with tasks

| To do this                         | Do this                                                                                                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mark a task complete or incomplete | Click its checkbox.                                                                                                                                       |
| Change a task's priority           | Click its priority label. Each click moves to the next priority: Low, then Medium, then High, then back to Low.                                           |
| Edit a task's text                 | Double-click the task, or click its pencil icon. Press **Enter** or click **Save** to keep changes. Press **Escape** or click **Cancel** to discard them. |
| Change a task's due date           | Open the task for editing and change the date field.                                                                                                      |
| Delete a task                      | Click its trash icon. Deletion is immediate and cannot be undone.                                                                                         |
| Reorder tasks                      | Drag the grip handle on the left of a task. Reordering works only in **My Tasks** with no priority filter selected and the sort set to **Manual**.        |

Blank edits are ignored, so a task cannot be saved with empty text.

Completed tasks stay in the list with a strikethrough. Click **Clear completed** below the list to remove all of them at once. This action has no confirmation step.

## 4. Filtering and sorting

- **Sidebar filters.** Choose My Tasks (everything), Today (open tasks due today), Upcoming (open tasks due after today; tasks without a due date are not included), or Completed. The counts show how many tasks are in each group.
- **Priority filters.** Choose Low, Medium, or High to show only tasks with that priority.
- **Sort.** Use the **Sort** menu above the list to choose Manual (your order), Priority, or Due date. Sorting by priority or due date does not change the saved order.

The list heading shows the current view and the number of tasks in it.

## 5. Analytics

Select **Analytics** in the top bar to see:

- **Completion rate:** the share of tasks that are completed.
- **Completed, Active, and Overdue counts.** Overdue means an open task whose due date has passed.
- **Completed in the last 7 days:** a bar for each day, with the newest day on the right.
- **Open tasks by priority:** how many open tasks are at each priority.

These figures are calculated from the tasks in your browser and update as you work.

## 6. Settings

Select **Settings** in the top bar, or the profile button, to change:

| Setting                             | Effect                                                         |
| ----------------------------------- | -------------------------------------------------------------- |
| **Display name**                    | Shown in the greeting (up to 40 characters).                   |
| **Default priority for new tasks**  | The priority pre-selected when you add a task.                 |
| **Celebrate completing everything** | When on, confetti plays when your last open task is completed. |

Changes are saved automatically.

**Delete all tasks** removes every task from this browser after a confirmation prompt. It cannot be undone. Export is not available, so keep a copy of anything you need before using it.

## 7. Theme

Use the sun and moon buttons in the top bar to switch between dark and light themes. Dark is the default. Your choice is remembered in this browser.

## 8. Motion

The app uses animation for the entrance effects, the mascots, the sakura petals, and the confetti. If your device has **reduce motion** turned on in its accessibility settings, these effects are turned off and the app stays fully usable.

## 9. Keyboard shortcuts and accessibility

- **Tab** and **Shift+Tab** move between controls.
- **Enter** adds a task from the add field, and saves an edit.
- **Escape** cancels an edit.
- Drag-to-reorder is mouse- and touch-only. Use the Sort menu for a different order.

## 10. Where your data lives

Tasks and settings are stored in your browser's local storage for this site. This means:

- Data stays on the device and in that browser. It is not synced to other devices or browsers.
- If you clear the browser's site data for this site, your tasks are deleted.
- Private or incognito windows keep data only until the window is closed.
- Changes made in one tab appear in other open tabs of the same browser.

## 11. Troubleshooting

| Problem                             | What to try                                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tasks disappeared                   | Check that you are using the same browser and profile. Clearing site data removes them.                  |
| Confetti or animations do not play  | Your system may have reduce motion turned on. This is intentional.                                       |
| Layout looks cramped on a phone     | Rotate the device or use landscape mode. The sidebar filters scroll horizontally on very narrow screens. |
| Text is hard to read in light theme | Switch back to dark theme, which has higher contrast.                                                    |
| The page does not load              | Check your connection, then reload. If the problem persists, check the status of the hosting platform.   |
