/**
 * Prior approval of every action, asked by the server itself through MCP elicitation: the client shows
 * the user the exact action and the server acts only on an explicit "accept". Fail closed: a client that
 * cannot ask, a refusal, a timeout or an error means nothing is done.
 */
import { randomBytes } from 'node:crypto';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { asking, BATCH_REF, batchHook, cutsRequests, inFields, plainQuestion, saysYes, written } from './batch/index.js';
import type { Action as Shown, Answer, Detail, Question } from './batch/index.js';
import { seen, seenText } from './seen.js';

export type ApprovalMode = 'elicit' | 'client';
export type Language = 'en' | 'fr';

export class ApprovalUnavailable extends Error {}

export class NotApproved extends Error {
  constructor(readonly outcome: 'decline' | 'cancel') {
    super(outcome);
  }
}

const T = {
  en: { space: 'Space', as: 'As', ref: 'Ref.', footer: 'Accept to do it now, refuse to cancel.' },
  fr: { space: 'Espace', as: 'En tant que', ref: 'Réf.', footer: 'Acceptez pour le faire maintenant, refusez pour annuler.' },
} as const;

export interface Request {
  action: string;
  as: string;
  space?: string;
  /** Only what is marked as a text has lines: a name or a post may come from anyone, who would add lines to the request. */
  details: [label: string, value: string | undefined, kind?: 'text'][];
}

/** The request in the user's words: in a list, an action is named by its space. */
function asShown(req: Request, lang: Language): Shown {
  const t = T[lang];
  const details: Detail[] = [];
  for (const [label, given = '', kind] of [[t.as, req.as], [t.space, req.space], ...req.details] satisfies Request['details']) {
    const value = kind === 'text' ? seenText(given, lang) : seen(given);
    if (value) details.push([label, value]);
  }
  return { title: written(['Twake Space', req.action], lang), details, about: [t.space] };
}

export function approvalMessage(req: Request, lang: Language, ref: string): string {
  const t = T[lang];
  const { title, details } = asShown(req, lang);
  return [title, ...details.map((detail) => written(detail, lang)), '', `${t.ref} ${ref} · ${t.footer}`].join('\n');
}

export class Approver {
  constructor(
    private readonly server: Server,
    readonly mode: ApprovalMode,
    readonly lang: Language,
    private readonly timeoutMs: number,
  ) {}

  /** Resolves when the user accepted; throws NotApproved or ApprovalUnavailable otherwise. */
  async confirm(req: Request): Promise<void> {
    const shown = asShown(req, this.lang);
    // a call approved in a batch whose text did not change goes through; approve_batch describing it stops here
    if (batchHook(() => ({ ...shown, text: approvalMessage(req, this.lang, BATCH_REF) })) === 'approved') return;
    if (this.mode === 'client') return;
    if (!this.server.getClientCapabilities()?.elicitation) {
      throw new ApprovalUnavailable(
        'This MCP client cannot ask the user for approval (no elicitation support), so mcp-twake-space refuses to act. ' +
          'Use a client that supports elicitation, or set TWAKE_SPACE_APPROVAL=client only if the client itself confirms every write tool with the user.',
      );
    }
    const question = cutsRequests(this.server.getClientVersion())
      ? inFields(shown, this.lang)
      : plainQuestion(approvalMessage(req, this.lang, randomBytes(3).toString('hex')));
    asking();
    const answer = await this.ask(question);
    if (!saysYes(answer, question)) throw new NotApproved(answer.action === 'cancel' ? 'cancel' : 'decline');
  }

  /** Puts a question to the user, one action or a batch: a request that fails, or that nobody answers, is a cancel. */
  async ask(question: Question): Promise<Answer> {
    try {
      const { action, content } = await this.server.elicitInput({ mode: 'form', ...question }, { timeout: this.timeoutMs });
      return { action, content };
    } catch {
      return { action: 'cancel' };
    }
  }
}
