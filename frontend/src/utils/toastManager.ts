type ToastListener = ((message: string, type: string) => void) | null;

let listener: ToastListener = null;

const toastManager = {
  subscribe(fn: ToastListener) {
    listener = fn;
  },

  show(message: string, type: string = "error") {

    if (listener) {
      listener(message, type);
    }
  },
};

export default toastManager;
