import { initToast } from "./components/toast.js";
import { initChat } from "./pages/chat.js";
import { wakeHealth } from "./services/api.js";

function bootstrap() {
  initToast();
  wakeHealth();
  initChat();
}

bootstrap();
