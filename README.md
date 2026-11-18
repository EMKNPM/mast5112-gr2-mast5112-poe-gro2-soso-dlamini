# Chef's Menu Manager (Final PoE)

A React Native (Expo, TypeScript) mobile app that lets a restaurant chef manage a menu: add, edit and delete dishes, search and filter the list, and view menu statistics.

**Module:** MAST5112 Mobile App Scripting, Portfolio of Evidence (Final PoE)
**Student:** Somila Dlamini (ST10537696)
**Lecturer:** Ngema Fakazi

**Demo video (unlisted):** (https://youtu.be/-pXZXVL9u2g?feature=shared)
**Repository:** (https://github.com/EMKNPM/mast5112-gr2-mast5112-poe-gro2-soso-dlamini)

## Background

Christoffel, a local restaurant owner, kept his menu on paper, which made it hard to update, organise and search. Part 2 delivered a first version that could add and view dishes. This final version completes the app with editing, deleting, searching, filtering and statistics, and improves the code and the user experience.

## Features

### 1. Manage menu items
- **Add** a dish with a name, description, course (Starter, Main Course or Dessert) and price.
- **Edit** any dish. The form opens pre-filled, and saving updates the list straight away.
- **Delete** a dish. The app asks "Are you sure?" first, then confirms the deletion.

### 2. Search and filter
- **Search** dishes by name (not case-sensitive).
- **Filter** by course using the All / Starter / Main Course / Dessert buttons.
- Search and filter work together. "Showing X of Y dishes" tells the chef how many match.
- **Clear search and filter** resets the list to show every dish.
- If nothing matches, a "No matching dishes" message appears with a button to clear.

### 3. Menu statistics
The Statistics screen shows:
- the total number of dishes
- the average price of all dishes
- the number of dishes in each course

### 4. Improvements since Part 2
- **One shared form** (`MenuItemForm`) is used by both the Add and Edit screens, instead of two copies of the same code.
- **Reusable components:** `MenuCard`, `StatCard` and `MenuItemForm`.
- **Reusable functions:** `validateMenuForm`, `filterMenuItems`, `calculateMenuStats`, `formatPrice`, `hasErrors`, `showMessage` and `confirmAction`. The last two replace the repeated phone-versus-browser checks.
- **Stronger validation:** the name needs at least 2 characters and cannot repeat another dish (a dish being edited may keep its own name), and the price must be a number above 0.
- **Better feedback:** each field shows its own error, and the error disappears as soon as the chef starts fixing it. Add, edit and delete all show a success message.
- **Clearer navigation:** every screen has a Cancel or back option, and the list has buttons for Add and Statistics.
- **Consistent look:** the same cards, buttons and colours are used on every screen.

### Validation rules

| Field | Rule |
|---|---|
| Dish Name | Required, at least 2 characters, not already used by another dish |
| Description | Required |
| Course | One of the three courses must be selected |
| Price | Required, a number greater than 0 (a decimal comma such as `99,50` is accepted) |

## Screens

| Screen | Title in the app | Purpose |
|---|---|---|
| `MainScreen` | My Profile | Start screen with the profile fields and a **Chef's Menu** button |
| `ViewDetails` | favourite Language | Choose a favourite programming language |
| `ListSkills` | My skills | Add and remove skills |
| `MenuListScreen` | Christoffel's Menu | View, search, filter, edit and delete dishes |
| `AddMenuItemScreen` | Add a New Dish | Add a dish |
| `EditMenuItemScreen` | Edit Menu Item | Change an existing dish |
| `MenuStatsScreen` | Menu Statistics | Total, average price and dishes per course |

The menu is reached from the **Chef's Menu** button on the My Profile screen.

## Tech stack

- [Expo](https://expo.dev/) and React Native, written in TypeScript
- [React Navigation](https://reactnavigation.org/) (native stack) for moving between screens
- [React Native Paper](https://callstack.github.io/react-native-paper/) for the radio buttons
- `react-native-safe-area-context` for safe-area handling

## How it works

- The menu list is held in React state in the `App` component. The add, update and delete functions live there too and are passed to the screens as props, so a change on one screen shows immediately on the others.
- The list is drawn with a `FlatList`. `filterMenuItems` returns only the dishes that match the search text and course, and the list shows that result.
- Statistics are worked out from the current list each time the Statistics screen opens, so they are always up to date.
- Data is kept in memory only, so the menu resets when the app restarts.

### Install

```bash
npm install
npx expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context react-native-paper
```

To run in a browser, also install the web packages:

```bash
npx expo install react-dom react-native-web
```

### Run

```bash
npx expo start -c
```

- **On a phone:** scan the QR code with Expo Go (the phone and computer must be on the same Wi-Fi).
- **In a browser:** run `npx expo start --web -c`.

### Setup note
This project starts from `index.ts`, which registers `App` with Expo (`registerRootComponent(App)`), and `package.json` has `"main": "index.ts"`. It does not use Expo Router, so the `expo-router` package and its `app.json` plugin entry were removed.

## Using the app

1. Open the app and tap **Chef's Menu**.
2. Tap **+ Add Menu Item**, fill in the details and save. The dish appears in the list.
3. Type in the search box or tap a course button to narrow the list. Tap **Clear search and filter** to show everything again.
4. Tap **Edit** on a dish, change something and tap **Save Changes**.
5. Tap **Delete** on a dish and confirm.
6. Tap **Statistics** to see the total, the average price and the dishes per course.
7. Try saving with empty or invalid fields to see the validation messages.

## Known notes

- In a web browser, messages and delete confirmations use the browser's own pop-ups. On a phone they are native alerts.
- The course is chosen with radio buttons rather than a dropdown picker.
- Menu items are not saved between app restarts.

## References

### Documentation used for the features

> Meta Platforms, Inc. 2026. FlatList. [Online]. Available at: https://reactnative.dev/docs/flatlist [Accessed: _add the date you opened it_].
>
> Meta Platforms, Inc. 2026. TextInput. [Online]. Available at: https://reactnative.dev/docs/0.86/textinput [Accessed: _add the date you opened it_].
>
> React Navigation. 2026. Passing parameters to routes. [Online]. Available at: https://reactnavigation.org/docs/params/ [Accessed: _add the date you opened it_].
>
> Meta Platforms, Inc. 2026. Sharing State Between Components. [Online]. Available at: https://react.dev/learn/sharing-state-between-components [Accessed: _add the date you opened it_].

### Videos and other sources

_List here only the videos and websites you actually watched or used. Use this format for a YouTube video:_

> Channel name. Year. Title of the video. [Video]. Available at: URL [Accessed: date].
