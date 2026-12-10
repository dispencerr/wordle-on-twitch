import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isValidChannelName, normalizeChannelName } from "@/app/lib/channel";
import ChannelClient from "./ChannelClient";

type ChannelPageProps = {
  params: Promise<{ channel: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({
  params,
}: ChannelPageProps): Promise<Metadata> {
  const channel = normalizeChannelName((await params).channel);
  if (!isValidChannelName(channel)) return {};

  return { title: `Wordle on Twitch – ${channel}` };
}

/**
 * The game connected to a Twitch channel, e.g. /myusername
 */
export default async function ChannelPage({
  params,
  searchParams,
}: ChannelPageProps) {
  const { channel: rawChannel } = await params;
  const channel = normalizeChannelName(rawChannel);

  if (!isValidChannelName(channel)) notFound();

  // One URL per channel: /MyUserName → /myusername, and drop the leftover
  // ?channel= that the redirect from old /?channel=name links carries over
  const hasOldChannelParam = "channel" in (await searchParams);
  if (channel !== rawChannel || hasOldChannelParam) redirect(`/${channel}`);

  return <ChannelClient channel={channel} />;
}
