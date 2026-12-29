// Découpe un flux « text/event-stream » en événements, même si les morceaux reçus
// coupent une ligne ou un événement en plein milieu. Aucune dépendance : testable sans téléphone.

export type RawSseEvent = { event: string; data: string };

export function createSseParser(onEvent: (event: RawSseEvent) => void) {
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];

  const dispatch = () => {
    if (dataLines.length > 0) {
      onEvent({ event: eventName || 'message', data: dataLines.join('\n') });
    }
    eventName = '';
    dataLines = [];
  };

  const processLine = (line: string) => {
    if (line === '') {
      dispatch(); // une ligne vide termine l'événement
      return;
    }
    if (line.startsWith(':')) return; // commentaire (souvent un « keep-alive »)
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') eventName = value;
    else if (field === 'data') dataLines.push(value);
    // « id » et « retry » ne servent pas ici.
  };

  return {
    // À appeler avec chaque morceau de texte reçu.
    push(chunk: string) {
      buffer += chunk;
      // Un « \r » en toute fin peut être suivi d'un « \n » dans le morceau suivant : on le garde en attente.
      const held = buffer.endsWith('\r') ? '\r' : '';
      const body = held ? buffer.slice(0, -1) : buffer;
      const lines = body.split(/\r\n|\n|\r/);
      const rest = lines.pop() ?? '';
      buffer = rest + held;
      for (const line of lines) processLine(line);
    },
    // À appeler quand le flux se termine. Un événement resté incomplet (coupure en plein milieu)
    // est jeté : mieux vaut ne rien afficher que du texte tronqué. Le client sait alors que
    // le flux s'est arrêté sans événement « fin ».
    flush() {
      buffer = '';
      eventName = '';
      dataLines = [];
    },
  };
}