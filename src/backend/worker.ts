import { AsyncLocalStorage } from "node:async_hooks"
import app from "./index"
import { OpenListDB } from "./durable-objects/OpenListDB"
import { setDbRequestScopeReader } from "./internal/model/db"

// Durable Object 类（DB_DRIVER=do 时使用），需在 wrangler.toml 声明
// new_sqlite_classes = ["OpenListDB"] 与对应的 binding。
export { OpenListDB }

const dbRequestScope = new AsyncLocalStorage<{
  env?: object
  rayId: string | null
}>()
setDbRequestScopeReader(() => dbRequestScope.getStore())

export default {
  fetch(...args: Parameters<typeof app.fetch>) {
    const [request, env] = args
    return dbRequestScope.run(
      {
        env: env && typeof env === "object" ? env : undefined,
        rayId: request.headers.get("cf-ray"),
      },
      () => app.fetch(...args),
    )
  },
}
