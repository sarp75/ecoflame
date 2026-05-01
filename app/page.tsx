"use client";
import { lorem } from "@/lib/lorem"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import React, { useEffect, useState } from "react";
import Loading from "@/app/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import DragonComponent from "@/components/dragon";
import { xpToLevel } from "@/lib/progression";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type DecisionResult, evaluateDecision } from "@/lib/player-decision";
import { baseTasks, localizeTasks, type LocalizedTask } from "@/lib/tasks";
import { useLang } from "@/components/lang-provider";

const fall_line = 20;
//import { textToColor } from "@/lib/profile";

/*
  did u know
  llms fail at parsing ascii text as well
                              _
                             (_)
         ___  __ _ _ __ _ __  _ _ __  _   _  ___
        / __|/ _` | '__| '_ \| | '_ \| | | |/ _ \
        \__ \ (_| | |  | |_) | | | | | |_| | (_) |
        |___/\__,_|_|  | .__/|_|_| |_|\__, |\___/
                       | |             __/ |
                       |_|            |___/




   gave you the whole book on how to get rich and you ain't even read it
   - ken carson

*/

export interface UserProfile {
  user_id: string;
  name: string;
  class: string;
  total_xp: number;
  coins: number;
  fights_left: number;
}
interface ClassLeaderboardRow {
  class: string;
  t_xp: number;
}
export type Task = LocalizedTask;
export default function Page() {
  const { t } = useLang();
  const sarpTr = (tr: string, en: string) => t({ tr, en });
  const [me, setMe] = useState<UserProfile | null>(null);
  const [myClass, setMyClass] = useState<UserProfile[] | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [decision, setDecision] = useState<DecisionResult | null>(null);
  const [globalLeaders, setGlobalLeaders] = useState<UserProfile[] | null>(
    null,
  );
  const [classLeaders, setClassLeaders] = useState<
    ClassLeaderboardRow[] | null
  >(null);
  useEffect(() => {
    const loadMe = async () => {
      const res = await fetch("/api/info");
      if (res.status === 599) {
        window.location.href = "/auth/sign-up-success";
        return;
      }
      if (!res.ok) toast.error(sarpTr("Bir hata oluştu", "Something went wrong"));

      const json = await res.json();
      setMe(json.data);
    };

    loadMe();
  }, []);

  const fetchClass = async () => {
    if (!me) throw new Error(sarpTr("Kullanıcı henüz hazır değil", "User not loaded yet"));
    const res = await fetch("/api/class", {
      method: "POST",
      //next: { revalidate: 60 },
      body: JSON.stringify({ wantedClass: me.class }),
    });
    if (!res.ok) throw new Error(sarpTr("Sınıf verisi alınamadı", "Failed to fetch class data"));

    const json = await res.json();
    setMyClass(json.data);
  };

  const fetchTasks = async () => {
    if (!me) throw new Error(sarpTr("Kullanıcı henüz hazır değil", "User not loaded yet"));
    const hardcoded = localizeTasks(baseTasks, (pair) => sarpTr(pair.tr, pair.en));
    setTasks(hardcoded);
    setSelectedTask((prev) => {
      if (prev) {
        return (
          hardcoded.find((item: Task) => item.id === prev.id) ??
          hardcoded[0] ??
          null
        );
      }
      return hardcoded[0] ?? null;
    });
  };
  const fetchGlobalLeaders = async () => {
    setGlobalLeaders(null);
    const res = await fetch("/api/leaderboard", { cache: "no-store" });
    if (!res.ok) throw new Error(sarpTr("Liderlik listesi alınamadı", "Failed to fetch leaderboard"));
    const json = await res.json();
    setGlobalLeaders(json.data ?? json);
  };
  const fetchClassLeaders = async () => {
    if (!me) throw new Error(sarpTr("Kullanıcı henüz hazır değil", "User not loaded yet"));
    setClassLeaders(null);
    const res = await fetch("/api/classboard", {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ wantedClass: me.class }),
    });
    if (!res.ok) throw new Error(sarpTr("Sınıf sıralaması alınamadı", "Failed to fetch classboard"));
    const json = await res.json();
    setClassLeaders(json.data ?? json);
  };
  useEffect(() => {
    if (!me || !selectedTask) {
      setDecision(null);
      return;
    }
    try {
      const result = evaluateDecision(
        {
          id: me.user_id,
          level: xpToLevel(me.total_xp),
          skill: Math.max(1, xpToLevel(me.total_xp) * 10),
          habitScore: me.fights_left,
        },
        {
          id: selectedTask.id,
          reward: selectedTask.xp,
          difficulty: Math.max(1, selectedTask.xp / 2),
        },
      );
      setDecision(result);
    } catch (err) {
      console.warn("decision model failed", err);
      setDecision(null);
    }
  }, [me, selectedTask]);
  //const filteredTasks = tasks.filter((task) => mapTaskToTab(task) === taskTab);

  /*useEffect(() => {
    const belongs = selectedTask && mapTaskToTab(selectedTask) === taskTab;
    if (!selectedTask || !belongs) {
      const fallback =
        tasks.find((task) => mapTaskToTab(task) === taskTab) || null;
      if (fallback !== selectedTask) {
        setSelectedTask(fallback);
      }
    }
  }, [taskTab, tasks, selectedTask]);*/

  if (!me) {
    return <Loading />; // fake suspense
  }

  return (
    <div className="flex flex-col p-3 justify-between h-screen w-screen bg-gradient-to-b bg-linear-to-r from-lime-700 via-emerald-400 to-emerald-600 ">
      <div className="flex flex-row gap-2 w-full justify-between" id="header">
        <div className="flex flex-row gap-2 items-center">
          <Avatar>
            <AvatarImage alt={me.name} />
            <AvatarFallback style={{ backgroundColor: textToColor(me.name) }}>
              {me.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <h2 className="dark:text-white">{me.name}</h2>
          <div className="flex items-center gap-1">
            <Badge
              variant="default"
              className="h-5 min-w-5 rounded-full px-1 text-center bg-blue-500"
            >
              {xpToLevel(me.total_xp)}
            </Badge>
            <Badge
              variant="default"
              className="h-6 min-w-6 rounded-full px-1 text-center bg-green-500"
            >
              {me.coins}
            </Badge>
          </div>

        </div>
        <div id="progressBar" className="w-1/4 fixed right-20 top-5">
          <div className="w-full h-4 rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-green-400 to-blue-400 hover:from-blue-300 hover:to-green-300 transition-all duration-500"
              style={{ width: `${(me.total_xp % 40) / 40 * 100}%` }}
            ></div>
            <center>    <Badge
              variant="default"
              className="h-6 min-w-6 rounded-full px-1 text-center bg-green-500 text-lg font-extrabold pt-1"
            >
              {(me.total_xp % 40)}/40 {sarpTr("TP", "XP")}
            </Badge>

              <h1 className=""></h1></center>
          </div>
        </div>
      </div>
      <div
        className="flex-grow flex items-center justify-center"
        id="middle-shit"
      >
        <DragonComponent {...me} />
      </div>
      <div
        id="footer"
        className="flex h-16 w-full justify-center items-stretch mb-3 text-center"
      >
        <Button className="h-full flex-1" asChild>
          <Link href="/savas">
            <img src={"/images/image2.png"} className="w-14 h-14 object-contain"></img>
            {sarpTr("Savaş", "Battle")}</Link>
        </Button>
        <Drawer>
          <DrawerTrigger asChild>
            <Button
              variant="outline"
              onClick={() => fetchClass()}
              className="h-full flex-1"
            >
              {sarpTr("Klan", "Clan")}
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <div className="mx-auto w-full max-w-sm">
              <DrawerHeader>
                <DrawerTitle className="text-xl">{sarpTr("Klanın", "Your clan")}</DrawerTitle>
              </DrawerHeader>

              <ScrollArea className=" w-full h-92 mb-8  rounded-md border">
                <div className="p-4">
                  <React.Fragment key={me.user_id}>
                    {myClass !== null ? (
                      <div className="flex flex-row text-center items-center align-center gap-2">
                        <Avatar>
                          <AvatarImage alt={me.name} />
                          <AvatarFallback
                            style={{
                              backgroundColor: textToColor(me.name),
                            }}
                          >
                            {me.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <h2
                          className={cn(
                            "text-sm dark:text-white",
                            me.user_id === me.user_id ? "bold" : "",
                          )}
                        >
                          {me.name}
                        </h2>
                        <Badge
                          variant="default"
                          className="h-5 min-w-5 rounded-full px-1 text-center bg-blue-500"
                        >
                          {xpToLevel(me.total_xp)}
                        </Badge>
                        <Badge
                          variant="default"
                          className="h-6 min-w-6 rounded-full px-1 text-center bg-green-500"
                        >
                          {me.coins}
                        </Badge>
                      </div>
                    ) : (
                      <></>
                    )}
                  </React.Fragment>
                  {myClass ? (
                    myClass.map((user) =>
                      user.user_id !== me.user_id ? (
                        <React.Fragment key={user.user_id}>
                          <Separator className="my-2" />
                          <div className="flex flex-row text-center items-center align-center gap-2">
                            <Avatar>
                              <AvatarImage alt={user.name} />
                              <AvatarFallback
                                style={{
                                  backgroundColor: textToColor(user.name),
                                }}
                              >
                                {user.name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <h2
                              className={cn(
                                "text-sm dark:text-white",
                                user.user_id === me.user_id ? "bold" : "",
                              )}
                            >
                              {user.name}
                            </h2>
                            <Badge
                              variant="default"
                              className="h-5 min-w-5 rounded-full px-1 text-center bg-blue-500"
                            >
                              {xpToLevel(user.total_xp)}
                            </Badge>
                            <Badge
                              variant="default"
                              className="h-6 min-w-6 rounded-full px-1 text-center bg-green-500"
                            >
                              {user.coins}
                            </Badge>
                          </div>
                        </React.Fragment>
                      ) : (
                        <React.Fragment
                          key={"emptyme" + user.user_id}
                        ></React.Fragment>
                      ),
                    )
                  ) : (
                    <>
                      <div className="flex flex-row text-center items-center align-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-6 w-[150px]" />
                      </div>
                      <Separator className="my-2" />
                      <div className="flex flex-row text-center items-center align-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-6 w-[175px]" />
                      </div>
                      <Separator className="my-2" />
                      <div className="flex flex-row text-center items-center align-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-6 w-[140px]" />
                      </div>
                      <Separator className="my-2" />
                    </>
                  )}
                </div>
              </ScrollArea>
            </div>
          </DrawerContent>
        </Drawer>
        <Drawer>
          <DrawerTrigger asChild>
            <Button
              variant="outline"
              className="h-full flex-1"
              onClick={() => fetchTasks()}
            >
              {sarpTr("Görev", "Tasks")}
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <div className="mx-auto w-full max-w-md">
              <DrawerHeader>
                <DrawerTitle className="text-xl">{sarpTr("Görevler", "Tasks")}</DrawerTitle>
              </DrawerHeader>
              <div className="grid gap-4 px-4 pb-6">
                <ScrollArea className="h-64 rounded-md border">
                  <div className="space-y-3 p-3">
                    {tasks.length ? (
                      tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => setSelectedTask(task)}
                          className={cn(
                            "w-full rounded-xl border p-3 text-left transition",
                            selectedTask?.id === task.id
                              ? "border-primary bg-primary/5"
                              : "hover:border-primary/40",
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium dark:text-white">
                              <img src={{
                                "recycle-paper": "https://minecraft.wiki/images/Paper_JE2_BE2.png?9c3be",
                                "recycle-plastic": "https://minecraft.wiki/images/Prismarine_Shard_JE2_BE2.png?ef03b",
                                "recycle-glass": "https://minecraft.wiki/images/Glass_Bottle_JE2_BE2.png?4b45e"
                              }[task.id] ?? "/images/i-15.png"} className="w-6 h-6 object-contain inline-block mr-1" />
                              {task.name}
                            </span>
                            <Badge variant="secondary">+{task.xp} XP</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {task.desc || sarpTr("Kanıt fotoğrafı yükle.", "Upload a proof photo.")}
                          </p>
                        </button>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {sarpTr("Bu kategoriye ait görev yok.", "No tasks in this category.")}
                      </p>
                    )}
                  </div>
                </ScrollArea>
                <div className="rounded-lg border p-4 space-y-3">
                  {selectedTask ? (
                    <>
                      <div>
                        <p className="text-xs uppercase text-muted-foreground">
                          {sarpTr("Seçilen görev", "Selected task")}
                        </p>
                        <p className="text-lg font-semibold dark:text-white">
                          {selectedTask.name}
                        </p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {selectedTask.desc || sarpTr("Kanıtını yükleyerek tamamla.", "Complete it by uploading proof.")}
                      </p>
                      {/*decision ? (
                        <div className="rounded-md border p-3 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span>Başlama ihtimali</span>
                            <span className="font-semibold">
                              {Math.round(decision.probability * 100)}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-muted-foreground">
                            <span>Akış oranı</span>
                            <span>{decision.flowRatio.toFixed(2)}</span>
                          </div>
                          {decision.flowWarning ? (
                            <p className="text-amber-600 text-[11px]">
                              {decision.flowWarning}
                            </p>
                          ) : null}
                        </div>
                      ) : null*/}
                      <div className="flex items-center gap-3">
                        <Badge variant="outline">+{selectedTask.xp} XP</Badge>
                        <Button asChild className="flex-1">
                          <Link href={`/upload?task_id=${selectedTask.id}`}>
                            {sarpTr("Kanıt yükle", "Upload proof")}
                          </Link>
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {sarpTr("Bir görevi seç ve detayları gör.", "Pick a task to see details.")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </DrawerContent>
        </Drawer>{" "}
        <Drawer>
          <DrawerTrigger asChild>
            <Button
              className="h-full flex-1"
              onClick={() => {
                fetchGlobalLeaders();
                fetchClassLeaders();
              }}
            >
              {sarpTr("Sıralama", "Leaderboard")}
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <Tabs className="w-full max-w-md px-8" defaultValue="global">
              <TabsList className="w-full justify-evenly  mt-4">
                <TabsTrigger value="global">Global</TabsTrigger>
                <TabsTrigger value="class">{sarpTr("Sınıf", "Class")}</TabsTrigger>
              </TabsList>
              <TabsContent value="global">
                <div className="mx-auto w-full max-w-sm">
                  <ScrollArea className="w-full h-92 mb-8 rounded-md border">
                    <div className="p-4 space-y-2">
                      {globalLeaders ? (
                        globalLeaders.map((user, index) => (
                          <React.Fragment key={user.user_id}>
                            {index > 0 && <Separator className="my-2" />}
                            <div
                              className={cn(
                                "flex items-center gap-3",
                                user.user_id === me.user_id ? "font-semibold [text-shadow:0_0_5px_#ffffff,0_0_20px_#aaddee]" : "",
                                index > fall_line ? "text-red-400 [text-shadow:0_0_5px_#ff0000,0_0_20px_#ff0000]" : ""
                              )}
                            >
                              <Badge variant="secondary" className={cn(
                                index == 0 && "bg-yellow-400 text-black",
                                index == 1 && "bg-gray-400 text-black",
                                index == 2 && "bg-orange-400 text-black"
                              )}>{index + 1}</Badge>
                              <Avatar>
                                <AvatarImage alt={user.name} />
                                <AvatarFallback
                                  style={{
                                    backgroundColor: textToColor(user.name),
                                  }}
                                >
                                  {user.name.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col flex-1">
                                <span className="text-sm dark:text-white">
                                  {user.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {user.class}
                                </span>
                              </div>
                              <Badge
                                variant="default"
                                className="h-5 min-w-5 rounded-full px-1 text-center bg-blue-500"
                              >
                                {xpToLevel(user.total_xp)}
                              </Badge>
                              <Badge
                                variant="default"
                                className="h-6 min-w-6 rounded-full px-1 text-center bg-green-500"
                              >
                                {user.coins}
                              </Badge>
                            </div>
                          </React.Fragment>
                        ))
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-8 w-32" />
                          </div>
                          <Separator className="my-2" />
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-8 w-32" />
                          </div>
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </TabsContent>
              <TabsContent value="class">
                <div className="mx-auto w-full max-w-sm">
                  <ScrollArea className="w-full h-92 mb-8 rounded-md border">
                    <div className="p-4 space-y-2">
                      {classLeaders ? (
                        classLeaders.map((entry, index) => (
                          <React.Fragment key={entry.class}>
                            {index > 0 && <Separator className="my-2" />}
                            <div className="flex items-center gap-3">
                              <Badge variant="secondary">{index + 1}</Badge>
                              <Avatar>
                                <AvatarImage alt={entry.class} />
                                <AvatarFallback
                                  style={{
                                    backgroundColor: textToColor(entry.class),
                                  }}
                                >
                                  {entry.class.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col flex-1">
                                <span className="text-sm dark:text-white">
                                  {entry.class}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {sarpTr("Toplam XP", "Total XP")}
                                </span>
                              </div>
                              <Badge
                                variant="default"
                                className="h-5 min-w-5 rounded-full px-1 text-center bg-blue-500"
                              >
                                {entry.t_xp}
                              </Badge>
                            </div>
                          </React.Fragment>
                        ))
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-8 w-32" />
                          </div>
                          <Separator className="my-2" />
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-8 w-32" />
                          </div>
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </TabsContent>
            </Tabs>
          </DrawerContent>
        </Drawer>
      </div>
    </div>
  );
}
// shiiii i love saying shiiiii in my comments shiiiiiiiii
// shihihiihihihihiiii
// hi, i would like to say feces if that is ok.
function textToColor(text: string) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return `hsl(${(hash + 150) % 360}, 70%, 50%)`;
}

// shiiiii keep old imports working
export { textToColor } from "@/lib/profile";
export { xpToLevel } from "@/lib/progression";

