import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
  console.log(
    `ONE WORLD. ONE WALL. API running on http://localhost:${env.PORT}`,
  );
});
