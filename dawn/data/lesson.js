export const chapters = [
  {
    image: 'upper-room', place: 'Jerusalem · Upper Room', reference: 'John 13:1–15',
    title: 'A table set for love',
    summary: 'On the night before his death, Jesus kneels to wash his disciples’ feet. At the table, he shows them what it means to serve.',
    audio: 'thursday',
    lines: [
      'Holy Thursday begins in the Upper Room. Jesus gathers his friends for a meal as the city prepares for Passover.',
      'Before the night is over, he takes a towel, kneels, and washes his disciples’ feet. The teacher does the work of a servant.',
      'He asks them to follow his example. Here, at the beginning of the Paschal journey, Jesus gives love a shape they can recognize and practice.'
    ]
  },
  {
    image: 'golgotha', place: 'Outside Jerusalem · Golgotha', reference: 'Luke 23:33–49',
    title: 'Love to the end',
    summary: 'Jesus is crucified at Golgotha. In the darkness of Good Friday, Christians remember the cost of his self-giving love.',
    audio: 'friday',
    lines: [
      'On Good Friday, Jesus is taken outside the city and crucified at the place called the Skull.',
      'Luke tells of darkness over the land, and of Jesus entrusting his spirit to the Father. Those who knew him stand at a distance and watch.',
      'Christians remember the cross as the place where Jesus gives himself in love. The grief of this day belongs to the mystery of Easter.'
    ]
  },
  {
    image: 'silence', place: 'Outside Jerusalem · The garden', reference: 'Luke 23:50–56',
    title: 'The long silence',
    summary: 'Jesus is laid in a rock-hewn tomb. The women see where his body is placed and wait through the Sabbath.',
    audio: 'saturday',
    lines: [
      'Joseph of Arimathea takes the body of Jesus down from the cross and lays it in a tomb cut into the rock.',
      'The women who came with Jesus from Galilee follow and see where he is laid. They prepare spices and rest on the Sabbath.',
      'Holy Saturday gives the story a space for waiting. The friends of Jesus do not yet know what the next morning will bring.'
    ]
  },
  {
    image: 'garden', place: 'Outside Jerusalem · The garden', reference: 'Luke 24:1–8',
    title: 'First light',
    summary: 'The women return with spices at dawn. The stone has been moved, and they hear that Jesus has risen.',
    audio: 'easter',
    lines: [
      'At dawn, the women come to the garden carrying the spices they prepared. They find the stone rolled away and the tomb open.',
      'Two messengers ask why they are looking for the living among the dead. The women remember what Jesus had told them.',
      'The Resurrection is at the heart of Christian hope. Jesus has passed through death into risen life, opening the way for us to share in it.'
    ]
  }
];

export const gardenDays = {
  friday: { name: 'Good Friday', image: 'golgotha', description: 'As daylight fades, Jesus is laid in the tomb. The stone closes the entrance.' },
  saturday: { name: 'Holy Saturday', image: 'silence', description: 'The garden is still. The tomb remains closed through the Sabbath.' },
  sunday: { name: 'Easter Sunday', image: 'garden', description: 'At dawn, the stone is rolled away. The women who came to the tomb are the first to hear the news.' }
};

export const lenses = {
  literal: { words: ['time', 'stone'], title: 'What happens in the passage?', detail: 'The women arrive at dawn and find the stone rolled away. Luke sets the Resurrection announcement in a place and at a time the witnesses can describe.' },
  allegorical: { words: ['stone', 'life'], title: 'What does this reveal about Christ?', detail: 'The open tomb points to Christ’s victory over death. The messengers’ question turns the women from searching for a body toward hearing that Christ is risen.' },
  moral: { words: ['memory'], title: 'How does this invite us to live?', detail: 'The women remember Jesus’ words when they face something they cannot explain. Their response invites us to remember what Jesus taught when fear or confusion shapes our choices.' },
  anagogical: { words: ['life'], title: 'Where does this lead our hope?', detail: 'The risen Christ points beyond the events of that morning toward eternal life with God. Easter gives Christians a reason to hope for resurrection.' }
};

export const concepts = [
  'On Good Friday, Jesus gives himself in love, even in death.',
  'Jesus is laid in the tomb. Holy Saturday makes space for grief, silence, and waiting.',
  'God raises Jesus to risen life. The empty tomb and the women’s witness point to this mystery.',
  'Christians share in Christ’s death and Resurrection through Baptism and are called to live a new life of love and service.'
];

export const decisions = {
  start: {
    choices: [['Check in with Sam', 'check'], ['Challenge the post in the chat', 'chat'], ['Keep walking', 'walk']]
  },
  check: {
    prompt: 'You stop and ask Sam what would help. Sam wants the photo taken down and asks you to stay.',
    feedback: 'Your first step gave Sam a chance to say what they needed.',
    choices: [['Stay with Sam and find a trusted adult together', 'repair'], ['Promise to fix everything by yourself', 'alone']]
  },
  chat: {
    prompt: 'You ask the group to delete the photo. Some people listen, while others keep replying.',
    feedback: 'Speaking up can change the group’s response. Sam still needs someone to listen.',
    choices: [['Leave the thread and check in with Sam', 'repair'], ['Keep arguing in the chat', 'alone']]
  },
  walk: {
    prompt: 'You walk past. The hallway empties and Sam is still there.',
    feedback: 'You have another chance to decide how to respond.',
    choices: [['Turn around and ask Sam what would help', 'repair'], ['Leave without checking in', 'alone']]
  },
  repair: {
    prompt: 'Sam has company and a say in what happens next.',
    feedback: 'You helped interrupt the harm and made room for repair. That is one way to practice self-giving love in an ordinary situation.'
  },
  alone: {
    prompt: 'Sam is still left to navigate some of the situation alone.',
    feedback: 'Replay the scene and try a response that asks what Sam wants and shares the responsibility for helping.'
  }
};

export const questions = [
  { prompt: 'Which scene comes just before the discovery of the empty tomb?', options: ['The meal in the Upper Room', 'The Sabbath wait after the burial', 'The washing of the disciples’ feet'], answer: 1, explanation: 'The women rest on the Sabbath and return to the tomb at dawn.' },
  { prompt: 'Which sense of Scripture asks how Easter shapes our hope for eternal life?', options: ['Literal', 'Moral', 'Anagogical'], answer: 2, explanation: 'The anagogical sense looks toward our final hope and life with God.' },
  { prompt: 'Which statement describes the Paschal Mystery?', options: ['Christ’s passage through death into risen life, which we are invited to share', 'The women’s journey to Jerusalem for Passover', 'The time between the Last Supper and the burial alone'], answer: 0, explanation: 'Christ’s death and Resurrection belong to one mystery, and Christians are invited to share in his new life.' }
];
