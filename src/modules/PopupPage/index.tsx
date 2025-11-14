import { configController } from "@/controllers/configController"
import { userController } from "@/controllers/userController"
import { themeHelper } from "@/helpers/themeHelper"
import { ConfigProvider } from "antd"
import { createRoot } from "react-dom/client"
import { PopupPage } from "./PopupPage"

export class PopupPageApp {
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
        <PopupPage />
      </ConfigProvider>
    )
  }
}

new PopupPageApp()
