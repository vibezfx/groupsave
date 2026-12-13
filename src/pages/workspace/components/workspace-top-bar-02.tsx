import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  IconHome,
  IconUsers,
  IconCalendar,
  IconSettings,
  IconPlus,
  IconLogout,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { Button } from "@/components/base/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useDataProvider } from "@/lib/data-provider";
import { useAuth } from "@/lib/auth/auth-provider";
import { useNavigate } from "react-router-dom";
import { useSignedAvatarUrl } from "@/lib/use-signed-avatar-url";
import { EXIT_DEMO_ROUTE, useIsDemo } from "@/lib/demo";

interface Tab {
  label: string;
  path: string;
  icon: Icon;
}

const demoTabs: Tab[] = [
  { label: "Overview", path: "/overview", icon: IconHome },
  { label: "Employees", path: "/employees", icon: IconUsers },
  { label: "Calendar", path: "/calendar", icon: IconCalendar },
  { label: "Settings", path: "/settings", icon: IconSettings },
];

function useRoutePrefix(): string {
  const { pathname } = useLocation();
  return pathname.startsWith("/demo") ? "/demo" : "";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function WorkspaceTopBar02() {
  const { pathname } = useLocation();
  const prefix = useRoutePrefix();
  const { useProfile } = useDataProvider();
  const { data: profile } = useProfile();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  // Demo-ness comes from useIsDemo() and nothing else — see src/lib/demo.ts.
  const isDemo = useIsDemo();
  const tabs: Tab[] = isDemo ? demoTabs : [
    { label:"Overview",path:"/overview",icon:IconHome },
    { label:"Groups",path:"/groups",icon:IconUsers },
    { label:"History",path:"/history",icon:IconCalendar },
    { label:"Settings",path:"/settings",icon:IconSettings }
  ];
  const avatarSrc = useSignedAvatarUrl(profile?.avatar_url);

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <><header className="flex h-12 shrink-0 items-center justify-between px-4 lg:px-6">
      <Link
        to={`${prefix}/overview`}
        className="font-heading text-[21px] font-semibold leading-6 tracking-tight text-foreground"
      >
        GroupSave
      </Link>

      <nav className="hidden items-center rounded-full bg-muted p-1 lg:flex">
        {tabs.map((tab) => {
          const href = `${prefix}${tab.path}`;
          const isActive =
            pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={tab.path}
              to={href}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm transition-colors",
                isActive
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <tab.icon className="size-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        <Button asChild size="sm">
          <Link to={isDemo ? "/demo/employees/new" : "/groups/new"}>
            <IconPlus className="size-4" />
            New
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account menu"
            className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Avatar className="h-8 w-8">
              {avatarSrc && <AvatarImage src={avatarSrc} alt={profile?.full_name ?? "Account"} />}
              <AvatarFallback className="text-xs">
                {profile?.full_name
                  ? getInitials(profile.full_name)
                  : user?.email?.[0]?.toUpperCase() ?? ""}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col">
                <span className="text-sm font-medium">
                  {profile?.full_name || "Account"}
                </span>
                {user?.email && (
                  <span className="text-xs text-muted-foreground">
                    {user.email}
                  </span>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isDemo ? (
              /* The demo has no session, so "Sign out" would be meaningless. Visitors
                 leave via a plain navigation to the marketing landing. */
              <DropdownMenuItem asChild>
                <Link to={EXIT_DEMO_ROUTE}>
                  <IconX className="size-4" />
                  Exit demo
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={handleSignOut}>
                <IconLogout className="size-4" />
                Sign out
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
<nav className="flex shrink-0 justify-evenly px-2 lg:hidden">{tabs.map(tab=><Link key={tab.path} to={prefix+tab.path} className={cn("flex items-center gap-1 rounded-full px-2 py-2 text-xs",pathname.startsWith(prefix+tab.path)?"bg-primary text-primary-foreground":"text-muted-foreground")}>{tab.label}</Link>)}</nav></>
  );
}
