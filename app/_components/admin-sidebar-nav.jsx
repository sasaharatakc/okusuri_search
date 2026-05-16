"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminSidebarGroups } from "@/src/admin/requirements.mjs";

export function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-card">
        <div className="section-eyebrow">Admin Console</div>
        <h2>運用メニュー</h2>
        <p>商品追加、取得設定、差分確認、通知、審査をこのサイドバーからたどれます。</p>
      </div>

      {adminSidebarGroups.map((group) => (
        <section className="admin-sidebar-group" key={group.title}>
          <h3>{group.title}</h3>
          <div className="admin-sidebar-links">
            {group.items.map((item) => {
              const isActive = item.href === "/admin"
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  className={`admin-sidebar-link ${isActive ? "is-active" : ""}`}
                  href={item.href}
                  key={item.href}
                >
                  <strong>{item.label}</strong>
                  <span>{item.description}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </aside>
  );
}
