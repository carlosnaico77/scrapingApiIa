export const GeminiSelectors = {
    Menu: {
        Button: '[data-test-id="bard-mode-menu-button"]',
        ModelItems: 'gem-menu-item[data-mode-id]',
        ModelLabel: '.label',
        ModelSublabel: '.sublabel',
        ThinkingLevelHoverItem: 'gem-menu-item[value="thinking_level"]',
        ThinkingLevelItems: 'gem-menu-item:not([data-mode-id]):not([value="thinking_level"])',
    },

    Chat: {
        InputEditor: '.ql-editor[contenteditable="true"]',
        SendButton: '[data-test-id="send-button-container"] gem-icon-button[aria-disabled="false"] button',
    },

    Response: {
        Container: 'response-container',
        Text: 'div.markdown.markdown-main-panel',
        ActionButtons: 'message-actions .buttons-container-v2',
    },

    SidePanel: {
        Container: 'bard-sidenav',
        ClosedClass: 'collapsed',
        OpenClass: 'expanded',
        ClosedWidth: 'var(--bard-sidenav-closed-width)',
        OpenWidth: 'var(--bard-sidenav-open-width)',
        CloseButton: '.close-sidenav-button',
        CloseButtonAriaLabel: 'Cerrar barra lateral',
        OpenButton: '[data-test-id="side-nav-sparkle-button"]',
        OpenButtonAriaLabel: 'Abrir barra lateral',
    }
} as const;
