[&larr; Manual Index](index.md)

# Theming support for Universal Viewer

> This document outlines the approach to support theming and customisation of the viewers appearance.

## Default Themes
Universal viewer comes with Dark, Light and Auto/System preference modes. 

- **Dark** - Default
- **Light** - New 
- **Auto**- Selects between Light and Dark themes based on user system preference 

Inbuilt Light and Dark themes have been built to conform WCAG 2.2 standards for contrast. 
 
Initially themes will be opt in via the options config property :
`enableThemeSupport : true;`


**@devnotes Modes for interacting with themes**
- User selectable via UI toggle `enableThemeInSettings`
- User interpreted via OS preference `data-theme='Auto'`
- Restricted/Fixed by Host website via config `activeThemes`
- Overriden by config and host css variables `customTheme`
- End user colour picker interface `Possibly via a react popover component`




## CSS variables integration
Theme support is based on custom css variables 
https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties

``` css
:root {
  --uv-theme-panel-bg-color: #fff;
}
```

### Internal variables vs CSS variables
Interally, UV uses less.js variables to build fixed values to the stylesheet. 

By using the CSS `var()` function, we can now apply a configurable overrides with css variables but maintain/preserve less variables as theme defaults. 
https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var 


``` less
@panel-bg: var(--uv-theme-panel-bg-color, @panel-dark-bg);
```


When `@panel-bg` is used, it outputs to the stylesheet as : 
``` css
background: var(--uv-theme-panel-bg-color, #212121);
// background: #fff;
```
Where the `@panel-dark-bg` value is used if the browser doesnt find the css variable `--uv-theme-panel-bg-color`.




## Top level CSS variables


#####  --uv-theme-canvas-bg-color

- Type `<color>`
- Used for 
- Less default



#####  --uv-theme-panel-bg-color

- Type `<color>`
- Used for 
- Less default


#####  --uv-theme-panel-text-color

- Type `<color>`
- Used for 
- Less default 


--- 

**@devnotes next few to be decided + expanded**


#####  --uv-theme-brand-primary-color
#####  --uv-theme-brand-secondary-color
#####  --uv-theme-highlight-color
#####   --uv-theme-heading-text-color
#####   --uv-theme-link-text-color
#####   --uv-theme-button-bg-color
#####   --uv-theme-button-text-color
#####   --uv-theme-dialog-text-color
#####   --uv-theme-dialog-bg-color


## Customisation


### Component level scoping for styles 
By using agnostic Less variables througout component stylesheets, we can build in inheritance and also scope css variables per component. 


``` less
// THEMES Config
:root {
  --uv-theme-panel-bg-color: #212121;
}

.rightPanel {
  --uv-theme-panel-bg-color: #7e0000;
}

// Variables
@panel-bg: var(--uv-theme-panel-bg-color, @panel-dark-bg);

// component level usage
.leftPanel {
  background: @panel-bg:
}

.rightPanel {
  background: @panel-bg:
}
```

This would output colours with the following scope: 
``` css
.leftPanel {
  background: var(--uv-theme-panel-bg-color, #212121);
  // background: #212121; 
}

.rightPanel {
  background: var(--uv-theme-panel-bg-color, #212121);
  // background: #7e0000;
}
```


### User defined themes

A website hosting UV can quickly build custom themes using the following processes. 

A custom data-theme value will still inherit the default dark theme values if a css variable is missing.

--- 

**@devnotes still to be decided**

1 - Add a data-theme value to the config 
`customTheme:"custom-brand-theme"`
This will set UV up to look for your own css variables

2 - Add your data attribute to your stylesheet
``` css
[data-theme="custom-brand-theme"] {
  ...
}
```

3 - Add your CSS variables to the data-theme scope. Any css properties not set will inherit the default dark theme values.

``` css
[data-theme="custom-brand-theme"] {

  .leftPanel,
  .rightPanel {
    --uv-theme-panel-text-color: var(--brand-color-2);
  }
}
```

4 - OS light/dark preference can be handled via media query  `prefers-color-scheme`
```
[data-theme="custom-brand-theme"] {
  :root {
    --uv-theme-panel-bg-color: #000;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --uv-theme-panel-bg-color: #fff;
    }
  }
}
```

## Accessible theme support
The following media query accessible aspects are being looked at:

- OS High contrast - forced-colours:active
- Contrast - prefers-contrast:more|less|custom
- Reduced transparency  - prefers-reduced-transparency:reduced