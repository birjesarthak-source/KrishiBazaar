import React from 'react';
import { Package, Phone, MessageCircle, ShoppingBag, MapPin, CheckCircle } from 'lucide-react';
import { resolveImageUrl, getCropImageByName } from '../api';

const STATUS_STEPS = ['Pending', 'Accepted', 'Dispatched', 'Completed'];

export default function OrdersView({ orders, onBrowseMarketplace }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="bg-gradient-to-r from-agri-900 to-agri-800 text-white rounded-3xl p-7 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="bg-white/10 text-emerald-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 inline-block">
            Direct-from-Farm Purchases
          </span>
          <h2 className="text-2xl sm:text-3xl font-black">My Direct Orders</h2>
          <p className="text-emerald-100/80 text-xs sm:text-sm mt-1">
            Track order fulfillment directly with your verified grower — zero middleman markups.
          </p>
        </div>
        <button
          onClick={onBrowseMarketplace}
          className="bg-white text-agri-900 hover:bg-emerald-50 font-bold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 self-start sm:self-center shrink-0"
        >
          <ShoppingBag className="w-4 h-4 text-agri-600" /> Browse More Harvests
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center space-y-3">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-extrabold text-slate-800">No direct orders placed yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Select any harvest listing in the marketplace and click "Order / Contact" to place a zero-commission order directly with a farmer.
          </p>
          <button
            onClick={onBrowseMarketplace}
            className="mt-2 bg-agri-600 hover:bg-agri-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm"
          >
            Explore Fresh Produce
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currentIdx = STATUS_STEPS.indexOf(order.status);
            const isCancelled = order.status === 'Cancelled';
            const cleanPhone = (order.farmer_phone || '').replace(/[^0-9]/g, '');

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveImageUrl(order.product_image, order.product_title)}
                      alt={order.product_title}
                      onError={(e) => {
                        e.currentTarget.src = getCropImageByName(order.product_title);
                      }}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-extrabold text-slate-400">Order #{order.id}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 font-semibold">{order.created_at}</span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mt-0.5">
                        {order.product_title}
                      </h3>
                      <p className="text-xs text-slate-600 font-semibold">
                        {order.quantity} {order.unit}s × ₹{order.unit_price} • Grower:{' '}
                        <span className="text-agri-700 font-bold">{order.farmer_name}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                    <div className="text-2xl font-black text-slate-900">
                      ₹{order.total_price.toLocaleString('en-IN')}
                    </div>
                    <div className="flex items-center gap-2">
                      {cleanPhone && (
                        <>
                          <a
                            href={`tel:+91${cleanPhone}`}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5" /> Call
                          </a>
                          <a
                            href={`https://wa.me/91${cleanPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Stepper */}
                {isCancelled ? (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-xs font-bold">
                    Order Cancelled — Stock has been returned to the farmer's listing.
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                    {STATUS_STEPS.map((step, idx) => {
                      const active = idx <= currentIdx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              active ? 'bg-agri-600' : 'bg-slate-200'
                            }`}
                          />
                          <div
                            className={`text-[11px] font-bold flex items-center gap-1 ${
                              active ? 'text-agri-700' : 'text-slate-400'
                            }`}
                          >
                            {active && <CheckCircle className="w-3 h-3 shrink-0" />}
                            <span>{step}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Delivery: {order.delivery_address}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
