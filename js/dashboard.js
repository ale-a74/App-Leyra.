    // ================= 1. DASHBOARD LOGIC =================
    function renderDashboard() {
      const activeCount = orders.filter(o => o.status === 'Pendiente' || o.status === 'En Proceso').length;
      const completedCount = orders.filter(o => o.status === 'Completado').length;

      document.getElementById('metric-active-jobs').innerText = activeCount;
      document.getElementById('metric-total-clients').innerText = clients.length;
      document.getElementById('metric-completed-jobs').innerText = completedCount;
      document.getElementById('metric-pending-quotes').innerText = quotes.length;

      const totalOrders = orders.length;
      const normalizedType = order => String(order.type || '').toLocaleLowerCase();
      const workTypes = [
        { id: 'printing', matches: type => type.includes('impresión') || type.includes('impresion') || type.includes('sticker') },
        { id: 'sublimation', matches: type => type.includes('sublim') },
        { id: 'design', matches: type => type.includes('diseño') || type.includes('diseno') }
      ];

      workTypes.forEach(({ id, matches }) => {
        const count = orders.filter(order => matches(normalizedType(order))).length;
        const percentage = totalOrders ? Math.round((count / totalOrders) * 100) : 0;
        document.getElementById(`stat-${id}-percent`).innerText = `${percentage}%`;
        document.getElementById(`stat-${id}-bar`).style.width = `${percentage}%`;
      });

      // Render Dashboard Orders List
      const container = document.getElementById('dashboard-orders-list');
      const recent = [...orders].reverse().slice(0, 4);

      if (recent.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-500 py-4 text-center">No hay órdenes registradas.</p>`;
        return;
      }

      container.innerHTML = recent.map(o => `
        <div class="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition">
          <div class="space-y-1">
            <div class="flex items-center space-x-2">
              <span class="font-bold text-xs text-brand-400">${o.id}</span>
              <span class="text-xs text-white font-medium">${escapeHtml(o.clientName)}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full ${getStatusBadgeClass(o.status)}">${o.status}</span>
            </div>
            <p class="text-xs text-slate-400 flex items-center space-x-1">
              <i class="fa-solid fa-location-dot text-slate-500"></i>
              <span>${escapeHtml(o.address)}</span>
            </p>
          </div>
          <button onclick="switchTab('orders')" class="text-xs text-slate-400 hover:text-brand-700 p-2" aria-label="Ver órdenes">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      `).join('');
    }
