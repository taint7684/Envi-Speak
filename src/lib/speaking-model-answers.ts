const introductions = [
  "I smile and say, ‘Hi, I’m Minh. I work with the design team.’ Then I ask the other person’s name. If we have time, I ask what they do.",
  "Last month, I introduced myself to a new teammate before a meeting. I told her what I was working on, then asked about her role. We found out we were working with the same client, so we agreed to share our notes.",
  "People often focus so much on what to say about themselves that they forget to give the other person a way into the conversation. For example, at a team lunch I could list my job duties, but mentioning a project we both know and asking what they’re working on would make the exchange more natural. A good introduction gives just enough detail for the other person to respond."
] as const;
const introductionFollowups = [
  [
    "I ask someone about their work when we first meet or when they tell me about a new job. I normally ask what they do and whether they like it.",
    "I might say, ‘Hi, I’m Minh. Is this your first time here?’ Then I listen and ask another question about what they say.",
    "I ask what they like to do on weekends. If they like a sport or a film I know, we can talk about that.",
    "I can end a conversation warmly on my own. If I’m nervous, I can ask a friend to practice with me. I like to say, ‘It was nice talking to you.’",
  ],
  [
    "I’d ask my friend to start with ‘What are you working on at the moment?’ Then I’d show them how to pick up one detail in the answer and ask a follow-up. That feels more like a conversation than a list of questions.",
    "The hardest part of an event is joining a group that’s already talking. I’d wait for a pause, say hello and ask something about the event. If they seemed busy, I’d talk to someone who was standing alone.",
    "I could ask directly what they enjoy, or share something I like and see how they respond. I prefer sharing something first because it gives them an example and takes away the pressure to think of a topic on the spot.",
    "Next time, I’d leave enough time to say a proper goodbye. I’d mention something I enjoyed about the conversation, then say I hope to see them again. That feels warmer than just saying I have to go.",
  ],
  [
    "If I only had half the time, I’d keep one question about what the person is working on now. I’d skip the details about their job title or career history. A specific question gives them room to talk about something that matters, even if the exchange is brief.",
    "I’d compare the two approaches by whether they make it easy for the other person to respond. A question about the event is a safe opening, but an observation about something we’re both watching may feel more natural. I’d judge both by the response they invite.",
    "Asking someone to name their hobbies can feel forced, especially in a formal setting. I’d bring up a shared situation instead, like the place we’re in or something we both noticed. That gives us a real starting point for finding common ground.",
    "My rule would be to end with one specific sign that I enjoyed the exchange. I might say, ‘I liked hearing about your project.’ I’d try it at different events and notice whether it still feels genuine when I’m in a hurry.",
  ],
] as const;

export function speakingModelAnswer(topic: number, level: number, index: number, chunk: string): string {
  if (topic === 0) return index === 0 ? introductions[level] : introductionFollowups[level][index - 1];
  const action = chunk.replace(/\byourself\b/g, "myself").replace(/\byour\b/g, "my").replace(/\byou\b/g, "I");
  const answers = [
    [
      `When I need to ${action}, I make a simple plan. I decide what to do first, and then I get started.`,
      `I need to ${action} when my plans change. For example, that can happen when I have a busy day at work.`,
      `I could say, “Could you give me a moment? I need to ${action} first.” Then I can explain what I need.`,
      `A short plan helps me ${action}. I write down the first step so I know where to start.`,
      `I could ask a friend to help me ${action}. My friend knows me well and can give me a simple idea.`,
    ],
    [
      `Last week I needed to ${action}, but I had very little time. I decided what mattered most and did that first. Afterward, I wrote down what I would change next time.`,
      `I’d help my friend ${action} by showing them one simple example. Then I’d ask them to try it in a situation they know. It’s easier to remember a step when you’ve actually used it.`,
      `The hardest part of trying to ${action} is finding time when other things need my attention. I’d set aside a short period when I can focus, and ask for help if I get stuck.`,
      `I could ${action} by following a plan or by deciding as I go. I prefer a short plan because it gives me a place to start, but I leave room to change it if something comes up.`,
      `Next time I need to ${action}, I’d get ready a little earlier. For example, I’d decide what I need the night before so I don’t have to make every decision at once.`,
    ],
    [
      `When people try to ${action}, I think they often overlook what a good result looks like. For example, I’ve spent time following a plan only to find it didn’t address the main problem. I’d check what matters first, then choose the steps that get me there.`,
      `If I had half the usual time to ${action}, I’d keep the step that makes the biggest difference and drop anything I could finish later. I’d also set a clear stopping point. That way, I could make progress without pretending I had time for everything.`,
      `I’d judge the two ways to ${action} by the result, the effort and what happens if something goes wrong. One approach might be faster, but I’d give more weight to the other if it were easier to adjust when plans change.`,
      `The usual way to ${action} can work when you have time and know what to expect. If the situation keeps changing, I’d try a smaller first step instead. It gives me a chance to see what works before I commit more time.`,
      `My rule when I need to ${action} is to try the smallest step that can teach me something useful. I’d test it in two different situations and check whether it saved time or made the result clearer. If it only worked once, I’d look at what was different.`,
    ],
  ];
  return answers[level][index];
}
