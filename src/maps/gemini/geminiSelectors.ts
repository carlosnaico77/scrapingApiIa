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
        AttachmentLoading: 'uploader-file-preview .gem-attachment-content.loading, uploader-file-preview mat-spinner'
    },

    Response: {
        Container: 'response-container',
        Text: 'div.markdown.markdown-main-panel',
        ActionButtons: 'message-actions .buttons-container-v2',
    },

    Sidenav: {
        Container: 'bard-sidenav',
        CollapsedContainer: 'bard-sidenav.collapsed',
        ExpandedContainer: 'bard-sidenav:not(.collapsed)',
        SparkleToggleButton: 'button[data-test-id="side-nav-sparkle-button"]',
    },

    Tools: {
        MenuButton: 'button:has(mat-icon[data-mat-icon-name="plus"])',
        CreateImageOption: 'button:has(mat-icon[data-mat-icon-name="image_create"])',
    },

    Drawer: {
        ActiveDrawerButton: 'gem-button[data-test-id="deselect-drawer-item-gem-button"]',
    },

} as const;
