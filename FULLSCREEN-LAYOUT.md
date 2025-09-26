# Fullscreen Layout Pattern

## Overview
This document describes the standardized pattern for creating fullscreen views in the telemedicine application.

## Global CSS Class
A global `.fullscreen-view` class is available in `App.vue` that provides:
- `position: fixed` positioning
- Full viewport dimensions (`100vh`, `100vw`)
- Zero margins and padding
- High z-index (1000)
- Overflow hidden

## Usage Pattern

### For Any New Fullscreen View:

```vue
<template>
  <div class="fullscreen-view your-component-name">
    <!-- Your content here -->
  </div>
</template>

<style scoped>
/* Only add component-specific styling, fullscreen is handled globally */
.your-component-name {
  flex-direction: row; /* or column, depending on layout */
}
</style>
```

### Examples

#### Login Page (2-column layout):
```vue
<template>
  <div class="fullscreen-view login-container">
    <div class="brand-section"><!-- Left column --></div>
    <div class="form-section"><!-- Right column --></div>
  </div>
</template>

<style scoped>
.login-container {
  flex-direction: row; /* 2-column layout */
}
</style>
```

#### Dashboard (full layout):
```vue
<template>
  <div class="fullscreen-view dashboard-container">
    <NLayout has-sider>
      <!-- Dashboard content -->
    </NLayout>
  </div>
</template>

<style scoped>
.dashboard-container {
  flex-direction: column; /* Vertical layout */
}
</style>
```

## Benefits
1. **Consistent fullscreen behavior** across all views
2. **No layout issues** with padding/margins
3. **Future-proof** - works regardless of parent containers
4. **Easy to implement** - just add the class
5. **Override protection** - `!important` declarations prevent conflicts

## Rules for Future Development
1. **Always use `.fullscreen-view` class** for views that need full viewport
2. **Never add positioning/sizing CSS** - let the global class handle it
3. **Only add layout-specific styling** (flex-direction, etc.)
4. **Test on different screen sizes** to ensure proper behavior

This pattern ensures consistent fullscreen behavior and prevents layout issues.