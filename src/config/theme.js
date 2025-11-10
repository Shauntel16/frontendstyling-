// Design tokens for TUT Library Management System Frontend
export const theme = {
  colors: {
    primary: {
      main: "#004E97",
      dark: "#003d7a",
      light: "#005fb3",
      hover: "#003366",
      description: "Primary brand color - TUT blue"
    },
    secondary: {
      main: "#00264d",
      dark: "#001a33",
      light: "#004080",
      description: "Secondary brand color - darker blue for gradients"
    },
    gray: {
      900: "#1f2937",
      800: "#374151",
      700: "#6b7280",
      600: "#9ca3af",
      500: "#d1d5db",
      400: "#e5e7eb",
      300: "#e2e8f0",
      200: "#f3f4f6",
      100: "#f9fafb",
      50: "#f8fafc",
      description: "Gray scale colors"
    },
    status: {
      success: {
        main: "#10b981",
        dark: "#059669",
        light: "#34d399",
        bg: "#d1fae5",
        description: "Success/positive actions"
      },
      error: {
        main: "#ef4444",
        dark: "#dc2626",
        light: "#f87171",
        bg: "#fee2e2",
        description: "Error/danger/delete actions"
      },
      warning: {
        main: "#f59e0b",
        dark: "#d97706",
        light: "#fbbf24",
        bg: "#fef3c7",
        description: "Warning/pending states"
      },
      info: {
        main: "#3b82f6",
        dark: "#2563eb",
        light: "#60a5fa",
        bg: "#dbeafe",
        description: "Info/neutral actions"
      },
      purple: {
        main: "#8b5cf6",
        dark: "#7c3aed",
        light: "#a78bfa",
        description: "Special/accent color"
      }
    },
    background: {
      default: "#ffffff",
      paper: "#ffffff",
      light: "#f9fafb",
      lighter: "#f8fafc",
      hover: "#f3f4f6",
      description: "Background colors"
    },
    text: {
      primary: "#1f2937",
      secondary: "#6b7280",
      tertiary: "#9ca3af",
      disabled: "#d1d5db",
      inverse: "#ffffff",
      description: "Text colors"
    },
    border: {
      default: "#e5e7eb",
      light: "#e2e8f0",
      dark: "#d1d5db",
      focus: "#004E97",
      description: "Border colors"
    }
  },
  typography: {
    fontFamily: {
      primary: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
      mono: "'Courier New', Courier, monospace",
      description: "Font families"
    },
    fontSize: {
      xs: "12px",
      sm: "13px",
      base: "14px",
      md: "15px",
      lg: "16px",
      xl: "18px",
      "2xl": "20px",
      "3xl": "24px",
      "4xl": "32px",
      "5xl": "36px",
      description: "Font sizes"
    },
    fontWeight: {
      normal: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
      description: "Font weights"
    },
    lineHeight: {
      tight: "1.25",
      normal: "1.5",
      relaxed: "1.6",
      loose: "1.75",
      description: "Line heights"
    }
  },
  spacing: {
    xs: "4px",
    sm: "8px",
    md: "10px",
    base: "12px",
    lg: "16px",
    xl: "20px",
    "2xl": "24px",
    "3xl": "28px",
    "4xl": "30px",
    "5xl": "40px",
    description: "Spacing scale (used for padding, margin, gap)"
  },
  borderRadius: {
    none: "0",
    sm: "4px",
    base: "6px",
    md: "8px",
    lg: "12px",
    xl: "16px",
    full: "50%",
    description: "Border radius values"
  },
  shadows: {
    none: "none",
    sm: "0 2px 8px rgba(0, 0, 0, 0.05)",
    base: "0 2px 8px rgba(0, 0, 0, 0.1)",
    md: "0 4px 12px rgba(0, 0, 0, 0.12)",
    lg: "0 15px 35px rgba(0, 0, 0, 0.7)",
    hover: "0 4px 12px rgba(0, 0, 0, 0.15)",
    description: "Box shadow values"
  },
  transitions: {
    fast: "0.15s ease",
    base: "0.2s ease",
    slow: "0.3s ease",
    description: "Transition durations and timing functions"
  },
  zIndex: {
    base: "1",
    dropdown: "10",
    sticky: "100",
    fixed: "200",
    modal: "1000",
    popover: "1100",
    tooltip: "1200",
    description: "Z-index scale"
  },
  breakpoints: {
    xs: "0px",
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px",
    description: "Media query breakpoints"
  },
  components: {
    button: {
      padding: {
        sm: "6px 12px",
        base: "10px 20px",
        lg: "16px 24px"
      },
      fontSize: "14px",
      fontWeight: "600",
      borderRadius: "6px",
      transition: "background 0.2s ease, transform 0.2s ease"
    },
    input: {
      padding: "10px 12px",
      fontSize: "14px",
      borderRadius: "6px",
      border: "1px solid #d1d5db",
      borderFocus: "1px solid #004E97"
    },
    card: {
      padding: "20px",
      borderRadius: "12px",
      background: "#ffffff",
      shadow: "0 4px 12px rgba(0, 0, 0, 0.12)"
    },
    table: {
      cellPadding: "12px 16px",
      headerBackground: "#f9fafb",
      borderColor: "#e5e7eb",
      hoverBackground: "#f9fafb"
    },
    tab: {
      padding: "10px 16px",
      fontSize: "14px",
      fontWeight: "500",
      borderRadius: "8px",
      background: {
        default: "#f3f4f6",
        active: "#004E97",
        hover: "#e5e7eb"
      },
      color: {
        default: "#6b7280",
        active: "#ffffff",
        hover: "#1f2937"
      }
    },
    badge: {
      padding: "4px 8px",
      fontSize: "12px",
      fontWeight: "600",
      borderRadius: "4px"
    },
    modal: {
      overlay: "rgba(0, 0, 0, 0.5)",
      padding: "24px",
      borderRadius: "12px",
      maxWidth: "600px",
      maxHeight: "80vh"
    }
  },
  layout: {
    container: {
      maxWidth: "1280px",
      padding: "20px"
    },
    sidebar: {
      width: "250px",
      collapsedWidth: "60px"
    },
    header: {
      height: "64px",
      padding: "20px"
    }
  },
  grid: {
    columns: 12,
    gutter: "20px",
    breakpoints: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px"
    }
  },
  gradients: {
    primary: "linear-gradient(120deg, #00264d, #004080)",
    light: "linear-gradient(180deg, #f9fafb 0%, #ffffff 100%)",
    description: "Gradient definitions"
  },
  animations: {
    fadeIn: {
      from: { opacity: "0" },
      to: { opacity: "1" },
      duration: "0.2s"
    },
    slideUp: {
      from: { transform: "translateY(10px)", opacity: "0" },
      to: { transform: "translateY(0)", opacity: "1" },
      duration: "0.3s"
    },
    scale: {
      from: { transform: "scale(0.95)" },
      to: { transform: "scale(1)" },
      duration: "0.2s"
    }
  },
  theme: {
    name: "Library Management System",
    version: "1.0.0",
    description: "Design tokens for TUT Library Management System Frontend",
    lastUpdated: "2025-01-27"
  }
};

export default theme;

