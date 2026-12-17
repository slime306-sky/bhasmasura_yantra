// From the shadcn dashboard-01 block (section-cards), adapted to accept OMS stat items.
import { cn } from "@/utils/cn";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

/** items: [{ title, value, action?, footer? }] */
export function SectionCards({ items, className }) {
  const cols = items.length === 3 ? "@xl/main:grid-cols-3" : "@xl/main:grid-cols-2 @5xl/main:grid-cols-4";
  return (
    <div className="@container/main">
      <div
        className={cn(
          "grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card",
          cols,
          className,
        )}
      >
        {items.map((item) => (
          <Card key={item.title} className="@container/card">
            <CardHeader>
              <CardDescription>{item.title}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{item.value}</CardTitle>
              {item.action && <CardAction>{item.action}</CardAction>}
            </CardHeader>
            {item.footer && <CardFooter className="flex-col items-start gap-1.5 text-sm">{item.footer}</CardFooter>}
          </Card>
        ))}
      </div>
    </div>
  );
}
