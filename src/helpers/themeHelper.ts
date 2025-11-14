import { theme, ThemeConfig } from 'antd'
import type { AliasToken } from 'antd/es/theme/internal'

const { getDesignToken } = theme
const defaultThemeTokenConfig: Partial<AliasToken> = {
  colorPrimary: '#832fff',
  colorPrimaryHover: '#772AE9',
  colorText: '#333333',
}

class ThemeHelper {

  get theme(): ThemeConfig {
    return {
      cssVar: true,
      token: this.themeToken,
    }
  }

  get themeToken(): Partial<AliasToken> {
    let tokenConfig = defaultThemeTokenConfig
    return getDesignToken({ token: tokenConfig })
  }
}

export const themeHelper = new ThemeHelper()