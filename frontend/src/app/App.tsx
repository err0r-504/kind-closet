import { RouterProvider } from "react-router";
import { Toaster } from "sonner";

import { router } from "@/app/router";

function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors closeButton />
    </>
  );
}

export default App;
