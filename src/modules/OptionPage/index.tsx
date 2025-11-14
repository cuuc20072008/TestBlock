import { configController } from "@/controllers/configController"
import { userController } from "@/controllers/userController"
import { themeHelper } from "@/helpers/themeHelper"
import { ConfigProvider } from "antd"
import { createRoot } from "react-dom/client"

import { OptionPage } from "./OptionPage"

export class OptionPageApp {
  constructor() {
    this.init()
  }
  private async init() {
    await configController.init()
    await userController.init()
    const container = document.getElementById("root")
    createRoot(container!).render(
      <ConfigProvider
        button={{ autoInsertSpace: false }}
        theme={themeHelper.theme}
      >
        <OptionPage />
      </ConfigProvider>
    )
  }
}

new OptionPageApp()
