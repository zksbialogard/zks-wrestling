export function clubPostResultMessage(input: { notify: boolean; video: boolean }) {
  if (input.notify && input.video) {
    return "Wiadomość opublikowana, film dodany, rodzice dostali powiadomienie.";
  }

  if (input.video) {
    return "Wiadomość opublikowana i film dodany.";
  }

  if (input.notify) {
    return "Wiadomość opublikowana. Powiadomienia wysłane do rodziców.";
  }

  return "Wiadomość opublikowana.";
}
