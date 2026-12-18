import { PublishCommand, SNSClient, SubscribeCommand } from "@aws-sdk/client-sns";
import { HttpError } from "./http";
import type { User } from "./types";

const sns = new SNSClient({});

export const subscribe = async (user: User) => {
  if (!user.email) throw new HttpError(400, "No email on your account");
  await sns.send(new SubscribeCommand({ TopicArn: process.env.ALERTS_TOPIC, Protocol: "email", Endpoint: user.email }));
  return { pending: true, email: user.email };
};

export const publish = (subject: string, message: string) =>
  sns.send(new PublishCommand({ TopicArn: process.env.ALERTS_TOPIC, Subject: subject.slice(0, 99), Message: message }));
