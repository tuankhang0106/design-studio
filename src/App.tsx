import { useState, useEffect, lazy, Suspense, Component, type ReactNode } from 'react'
import { BrowserRouter, NavLink, Routes, Route, Navigate } from 'react-router-dom'
import {
  TableProperties,
  Palette,
  Sparkles,
  Layers,
  BadgeCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { TooltipProvider } from '@/components/ui/tooltip'

const DigitalSignaturePage = lazy(() => import('./pages/DigitalSignaturePage'))
const PosterCreatorPage = lazy(() => import('./pages/PosterCreatorPage'))
const SizeChartCreatorPage = lazy(() => import('./pages/SizeChartCreatorPage'))
const ColorPalettePage = lazy(() => import('./pages/ColorPalettePage'))
const MockupColorPage = lazy(() => import('./pages/MockupColorPage'))

const DESIGN_TOOLS = [
  {
    to: '/digital-signature',
    icon: BadgeCheck,
    name: 'Chữ Ký Số',
    desc: 'Tạo tem xác thực Signature Valid tùy chỉnh ngày giờ',
    badge: 'Tem ký',
  },
  {
    to: '/poster',
    icon: Sparkles,
    name: 'Tạo Poster (9:16)',
    desc: 'Tách nền, bảng size & tạo poster sản phẩm',
    badge: '9:16',
  },
  {
    to: '/size-chart',
    icon: TableProperties,
    name: 'Bảng Size (16:9)',
    desc: 'Thiết kế bảng size thông số chuẩn 16:9',
    badge: '16:9',
  },
  {
    to: '/color-palette',
    icon: Palette,
    name: 'Bảng Màu',
    desc: 'Đóng dấu watermark bảng màu & mẫu vải',
    badge: 'Màu vải',
  },
  {
    to: '/mockup-color',
    icon: Layers,
    name: 'Phối Màu',
    desc: 'Phối màu sản phẩm & bảng màu vải thực tế',
    badge: 'Mockup',
  },
] as const

class PageErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Lỗi không xác định' }
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught UI error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center p-8 bg-[var(--bg)] text-[var(--text)]">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm flex flex-col gap-3 text-center">
            <h2 className="text-sm font-bold text-red-600">Không thể hiển thị trang hiện tại</h2>
            <p className="text-xs text-[var(--muted)] break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mx-auto px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#006139] hover:bg-[#004d2d] cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function PageFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-12">
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#006139] animate-spin" />
        <span className="text-[11px] font-medium text-[var(--muted)]">Đang nạp công cụ thiết kế...</span>
      </div>
    </div>
  )
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [aiReady, setAiReady] = useState<boolean | null>(null)

  useEffect(() => {
    const check = () => {
      fetch('/health')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => setAiReady(Boolean(data?.status === 'ok')))
        .catch(() => setAiReady(false))
    }
    check()
    const timer = setInterval(check, 6000)
    return () => clearInterval(timer)
  }, [])

  return (
    <aside
      className={`flex-shrink-0 flex flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-300 select-none ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div
        className={`py-3.5 border-b border-[var(--border)] flex items-center transition-all ${
          collapsed ? 'px-2 justify-center flex-col gap-2' : 'px-4 justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
            <img
              src="/icon_light.png"
              alt="DESIGN STUDIO"
              className="w-full h-full object-contain filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.12)]"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-wide font-heading text-[#006139] truncate leading-none">
                DESIGN STUDIO
              </span>
              <span className="text-[9px] font-semibold tracking-widest text-[var(--muted)] uppercase truncate mt-1">
                ĐỒ HỌA ĐỒNG PHỤC
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="p-1.5 rounded-lg hover:bg-black/5 text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer shrink-0"
          title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
      </div>

      <nav className="flex-1 p-2.5 flex flex-col gap-1 overflow-y-auto">
        {!collapsed && (
          <span className="px-3 pt-2 pb-1 text-[10px] font-bold tracking-wider text-[var(--muted)] uppercase">
            Công Cụ Thiết Kế
          </span>
        )}
        {DESIGN_TOOLS.map((tool) => {
          const ToolIcon = tool.icon
          return (
            <NavLink
              key={tool.to}
              to={tool.to}
              title={tool.desc}
              className={({ isActive }) =>
                `flex items-center rounded-xl text-xs font-medium transition-all ${
                  collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${isActive ? 'tab-rgb-active shadow-xs text-[#006139]' : 'tab-rgb-item'}`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
                    <ToolIcon size={16} className={isActive ? 'text-[#006139]' : 'text-[var(--muted)]'} />
                    {!collapsed && (
                      <span className={isActive ? 'text-[#006139] font-bold' : ''}>{tool.name}</span>
                    )}
                  </div>
                  {!collapsed && tool.badge && (
                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-[#006139]/10 text-[#006139] border border-[#006139]/20">
                      {tool.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto p-3 border-t border-[var(--border)]">
        <div
          className={`p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] flex flex-col gap-1 shadow-xs ${
            collapsed ? 'items-center' : ''
          }`}
          title="Trạng thái máy chủ tách nền AI U2-Net cục bộ (cổng 8200)"
        >
          {!collapsed && (
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-semibold text-[var(--muted)] tracking-wider">TÁCH NỀN AI</span>
              <span className="font-bold text-[#006139]">U2-Net</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[10px]">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: aiReady ? '#006139' : aiReady === false ? '#F59E0B' : '#94A3B8',
                boxShadow: aiReady ? '0 0 8px rgba(0, 97, 57, 0.5)' : 'none',
              }}
            />
            {!collapsed && (
              <span className="text-[var(--muted)] font-medium truncate">
                {aiReady ? 'Sẵn sàng (8200)' : aiReady === false ? 'Dùng Canvas dự phòng' : 'Đang kiểm tra...'}
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  )

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarCollapsed(true)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <BrowserRouter>
      <TooltipProvider>
        <div className="flex h-screen overflow-hidden bg-[var(--bg)] text-[var(--text)]">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((prev) => !prev)}
          />
          <main className="flex-1 h-full min-w-0 min-h-0 flex flex-col p-0 overflow-hidden">
            <PageErrorBoundary>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/poster" replace />} />
                  <Route path="/digital-signature" element={<DigitalSignaturePage />} />
                  <Route path="/poster" element={<PosterCreatorPage />} />
                  <Route path="/size-chart" element={<SizeChartCreatorPage />} />
                  <Route path="/color-palette" element={<ColorPalettePage />} />
                  <Route path="/mockup-color" element={<MockupColorPage />} />
                  <Route path="*" element={<Navigate to="/poster" replace />} />
                </Routes>
              </Suspense>
            </PageErrorBoundary>
          </main>
        </div>
      </TooltipProvider>
    </BrowserRouter>
  )
}
