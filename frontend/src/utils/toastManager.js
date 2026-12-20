let listener = null;

const toastManager = {
  subscribe(fn) {
    listener = fn;
  },

  show(message, type = "error") {

    if (listener) {
      listener(message, type);
    }
  },
};

export default toastManager;
