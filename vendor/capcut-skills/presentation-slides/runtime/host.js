import { createTranslationSync as e, getLocale as t, initializeI18n as n, t as r, translateDocument as i } from "./i18n.js";
var a = Object.create, o = Object.defineProperty, s = Object.getOwnPropertyDescriptor, c = Object.getOwnPropertyNames, l = Object.getPrototypeOf, u = Object.prototype.hasOwnProperty, d = (e, t) => () => (t || (e((t = { exports: {} }).exports, t), e = null), t.exports), f = (e, t, n, r) => {
	if (t && typeof t == "object" || typeof t == "function") for (var i = c(t), a = 0, l = i.length, d; a < l; a++) d = i[a], !u.call(e, d) && d !== n && o(e, d, {
		get: ((e) => t[e]).bind(null, d),
		enumerable: !(r = s(t, d)) || r.enumerable
	});
	return e;
}, p = (e, t, n) => (n = e == null ? {} : a(l(e)), f(t || !e || !e.__esModule || !u.call(e, "default") ? o(n, "default", {
	value: e,
	enumerable: !0
}) : n, e));
function m(e) {
	let t, n = !1;
	function r() {
		let e = new URLSearchParams(location.search);
		document.documentElement.toggleAttribute("data-codex-browser", typeof document.oai?.annotation?.request == "function" || e.get("role") === "speaker" && e.get("host") === "codex");
	}
	r(), document.addEventListener("fullscreenchange", r);
	function i(e) {
		r(), clearTimeout(t), document.body.dataset.presentationControls = "true", e && !n && (t = setTimeout(() => {
			delete document.body.dataset.presentationControls;
		}, e));
	}
	function a() {
		document.body.hasAttribute("data-presentation") && (n = !1, clearTimeout(t), t = setTimeout(() => {
			delete document.body.dataset.presentationControls;
		}, 350));
	}
	for (let e of document.querySelectorAll(".presentation-top, .presentation-bottom")) e.addEventListener("mouseenter", () => {
		n = !0, i();
	});
	return e.addEventListener("mouseenter", a), window.addEventListener("pagehide", () => clearTimeout(t)), i;
}
function h(e, t, n) {
	return t in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function g(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t], r = Object.keys(n);
		typeof Object.getOwnPropertySymbols == "function" && (r = r.concat(Object.getOwnPropertySymbols(n).filter(function(e) {
			return Object.getOwnPropertyDescriptor(n, e).enumerable;
		}))), r.forEach(function(t) {
			h(e, t, n[t]);
		});
	}
	return e;
}
function _(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function v(e, t) {
	return t ??= {}, Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : _(Object(t)).forEach(function(n) {
		Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
	}), e;
}
var y = /* @__PURE__ */ d(((e) => {
	var t = Symbol.for("react.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.provider"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.iterator;
	function p(e) {
		return typeof e != "object" || !e ? null : (e = f && e[f] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var m = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, h = Object.assign, g = {};
	function _(e, t, n) {
		this.props = e, this.context = t, this.refs = g, this.updater = n || m;
	}
	_.prototype.isReactComponent = {}, _.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, _.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function v() {}
	v.prototype = _.prototype;
	function y(e, t, n) {
		this.props = e, this.context = t, this.refs = g, this.updater = n || m;
	}
	var b = y.prototype = new v();
	b.constructor = y, h(b, _.prototype), b.isPureReactComponent = !0;
	var x = Array.isArray, S = Object.prototype.hasOwnProperty, C = { current: null }, w = {
		key: !0,
		ref: !0,
		__self: !0,
		__source: !0
	};
	function T(e, n, r) {
		var i, a = {}, o = null, s = null;
		if (n != null) for (i in n.ref !== void 0 && (s = n.ref), n.key !== void 0 && (o = "" + n.key), n) S.call(n, i) && !w.hasOwnProperty(i) && (a[i] = n[i]);
		var c = arguments.length - 2;
		if (c === 1) a.children = r;
		else if (1 < c) {
			for (var l = Array(c), u = 0; u < c; u++) l[u] = arguments[u + 2];
			a.children = l;
		}
		if (e && e.defaultProps) for (i in c = e.defaultProps, c) a[i] === void 0 && (a[i] = c[i]);
		return {
			$$typeof: t,
			type: e,
			key: o,
			ref: s,
			props: a,
			_owner: C.current
		};
	}
	function E(e, n) {
		return {
			$$typeof: t,
			type: e.type,
			key: n,
			ref: e.ref,
			props: e.props,
			_owner: e._owner
		};
	}
	function ee(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function te(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var ne = /\/+/g;
	function re(e, t) {
		return typeof e == "object" && e && e.key != null ? te("" + e.key) : t.toString(36);
	}
	function ie(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n: c = !0;
			}
		}
		if (c) return c = e, o = o(c), e = a === "" ? "." + re(c, 0) : a, x(o) ? (i = "", e != null && (i = e.replace(ne, "$&/") + "/"), ie(o, r, i, "", function(e) {
			return e;
		})) : o != null && (ee(o) && (o = E(o, i + (!o.key || c && c.key === o.key ? "" : ("" + o.key).replace(ne, "$&/") + "/") + e)), r.push(o)), 1;
		if (c = 0, a = a === "" ? "." : a + ":", x(e)) for (var l = 0; l < e.length; l++) {
			s = e[l];
			var u = a + re(s, l);
			c += ie(s, r, i, u, o);
		}
		else if (u = p(e), typeof u == "function") for (e = u.call(e), l = 0; !(s = e.next()).done;) s = s.value, u = a + re(s, l++), c += ie(s, r, i, u, o);
		else if (s === "object") throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		return c;
	}
	function ae(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return ie(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function oe(e) {
		if (e._status === -1) {
			var t = e._result;
			t = t(), t.then(function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = t);
			}, function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = t);
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var se = { current: null }, ce = { transition: null }, le = {
		ReactCurrentDispatcher: se,
		ReactCurrentBatchConfig: ce,
		ReactCurrentOwner: C
	};
	e.Children = {
		map: ae,
		forEach: function(e, t, n) {
			ae(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return ae(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return ae(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!ee(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	}, e.Component = _, e.Fragment = r, e.Profiler = a, e.PureComponent = y, e.StrictMode = i, e.Suspense = l, e.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = le, e.cloneElement = function(e, n, r) {
		if (e == null) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + e + ".");
		var i = h({}, e.props), a = e.key, o = e.ref, s = e._owner;
		if (n != null) {
			if (n.ref !== void 0 && (o = n.ref, s = C.current), n.key !== void 0 && (a = "" + n.key), e.type && e.type.defaultProps) var c = e.type.defaultProps;
			for (l in n) S.call(n, l) && !w.hasOwnProperty(l) && (i[l] = n[l] === void 0 && c !== void 0 ? c[l] : n[l]);
		}
		var l = arguments.length - 2;
		if (l === 1) i.children = r;
		else if (1 < l) {
			c = Array(l);
			for (var u = 0; u < l; u++) c[u] = arguments[u + 2];
			i.children = c;
		}
		return {
			$$typeof: t,
			type: e.type,
			key: a,
			ref: o,
			props: i,
			_owner: s
		};
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null,
			_defaultValue: null,
			_globalName: null
		}, e.Provider = {
			$$typeof: o,
			_context: e
		}, e.Consumer = e;
	}, e.createElement = T, e.createFactory = function(e) {
		var t = T.bind(null, e);
		return t.type = e, t;
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = ee, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: oe
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = function(e) {
		var t = ce.transition;
		ce.transition = {};
		try {
			e();
		} finally {
			ce.transition = t;
		}
	}, e.unstable_act = function() {
		throw Error("act(...) is not supported in production builds of React.");
	}, e.useCallback = function(e, t) {
		return se.current.useCallback(e, t);
	}, e.useContext = function(e) {
		return se.current.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e) {
		return se.current.useDeferredValue(e);
	}, e.useEffect = function(e, t) {
		return se.current.useEffect(e, t);
	}, e.useId = function() {
		return se.current.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return se.current.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return se.current.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return se.current.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return se.current.useMemo(e, t);
	}, e.useReducer = function(e, t, n) {
		return se.current.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return se.current.useRef(e);
	}, e.useState = function(e) {
		return se.current.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return se.current.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return se.current.useTransition();
	}, e.version = "18.2.0";
})), b = /* @__PURE__ */ d(((e, t) => {
	t.exports = y();
})), x = /* @__PURE__ */ d(((e) => {
	var t = b(), n = Symbol.for("react.element"), r = Symbol.for("react.fragment"), i = Object.prototype.hasOwnProperty, a = t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, o = {
		key: !0,
		ref: !0,
		__self: !0,
		__source: !0
	};
	function s(e, t, r) {
		var s, c = {}, l = null, u = null;
		for (s in r !== void 0 && (l = "" + r), t.key !== void 0 && (l = "" + t.key), t.ref !== void 0 && (u = t.ref), t) i.call(t, s) && !o.hasOwnProperty(s) && (c[s] = t[s]);
		if (e && e.defaultProps) for (s in t = e.defaultProps, t) c[s] === void 0 && (c[s] = t[s]);
		return {
			$$typeof: n,
			type: e,
			key: l,
			ref: u,
			props: c,
			_owner: a.current
		};
	}
	e.Fragment = r, e.jsx = s, e.jsxs = s;
})), S = /* @__PURE__ */ d(((e, t) => {
	t.exports = x();
})), C = /* @__PURE__ */ p(b()), w = S();
function T() {
	return T = Object.assign ? Object.assign.bind() : function(e) {
		for (var t = 1; t < arguments.length; t++) {
			var n = arguments[t];
			for (var r in n) ({}).hasOwnProperty.call(n, r) && (e[r] = n[r]);
		}
		return e;
	}, T.apply(null, arguments);
}
function E(e, t) {
	if (e == null) return {};
	var n = {};
	for (var r in e) if ({}.hasOwnProperty.call(e, r)) {
		if (t.indexOf(r) !== -1) continue;
		n[r] = e[r];
	}
	return n;
}
function ee(e, t) {
	return ee = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, ee(e, t);
}
function te(e, t) {
	e.prototype = Object.create(t.prototype), e.prototype.constructor = e, ee(e, t);
}
function ne(e, t) {
	return e.classList ? !!t && e.classList.contains(t) : (" " + (e.className.baseVal || e.className) + " ").indexOf(" " + t + " ") !== -1;
}
function re(e, t) {
	e.classList ? e.classList.add(t) : ne(e, t) || (typeof e.className == "string" ? e.className = e.className + " " + t : e.setAttribute("class", (e.className && e.className.baseVal || "") + " " + t));
}
function ie(e, t) {
	return e.replace(RegExp("(^|\\s)" + t + "(?:\\s|$)", "g"), "$1").replace(/\s+/g, " ").replace(/^\s*|\s*$/g, "");
}
function ae(e, t) {
	e.classList ? e.classList.remove(t) : typeof e.className == "string" ? e.className = ie(e.className, t) : e.setAttribute("class", ie(e.className && e.className.baseVal || "", t));
}
var oe = /* @__PURE__ */ d(((e) => {
	function t(e, t) {
		var n = e.length;
		e.push(t);
		a: for (; 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break a;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			a: for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break a;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = typeof setTimeout == "function" ? setTimeout : null, _ = typeof clearTimeout == "function" ? clearTimeout : null, v = typeof setImmediate < "u" ? setImmediate : null;
	typeof navigator < "u" && navigator.scheduling !== void 0 && navigator.scheduling.isInputPending !== void 0 && navigator.scheduling.isInputPending.bind(navigator.scheduling);
	function y(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function b(e) {
		if (h = !1, y(e), !m) {
			if (n(c) !== null) m = !0, ae(x);
			else {
				var t = n(l);
				t !== null && oe(b, t.startTime - e);
			}
		}
	}
	function x(t, i) {
		m = !1, h && (h = !1, _(w), w = -1), p = !0;
		var a = f;
		try {
			for (y(i), d = n(c); d !== null && (!(d.expirationTime > i) || t && !ee());) {
				var o = d.callback;
				if (typeof o == "function") {
					d.callback = null, f = d.priorityLevel;
					var s = o(d.expirationTime <= i);
					i = e.unstable_now(), typeof s == "function" ? d.callback = s : d === n(c) && r(c), y(i);
				} else r(c);
				d = n(c);
			}
			if (d !== null) var u = !0;
			else {
				var g = n(l);
				g !== null && oe(b, g.startTime - i), u = !1;
			}
			return u;
		} finally {
			d = null, f = a, p = !1;
		}
	}
	var S = !1, C = null, w = -1, T = 5, E = -1;
	function ee() {
		return !(e.unstable_now() - E < T);
	}
	function te() {
		if (C !== null) {
			var t = e.unstable_now();
			E = t;
			var n = !0;
			try {
				n = C(!0, t);
			} finally {
				n ? ne() : (S = !1, C = null);
			}
		} else S = !1;
	}
	var ne;
	if (typeof v == "function") ne = function() {
		v(te);
	};
	else if (typeof MessageChannel < "u") {
		var re = new MessageChannel(), ie = re.port2;
		re.port1.onmessage = te, ne = function() {
			ie.postMessage(null);
		};
	} else ne = function() {
		g(te, 0);
	};
	function ae(e) {
		C = e, S || (S = !0, ne());
	}
	function oe(t, n) {
		w = g(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_continueExecution = function() {
		m || p || (m = !0, ae(x));
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : T = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_getFirstCallbackNode = function() {
		return n(c);
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_pauseExecution = function() {}, e.unstable_requestPaint = function() {}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 1073741823;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (_(w), w = -1) : h = !0, oe(b, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, ae(x))), r;
	}, e.unstable_shouldYield = ee, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), se = /* @__PURE__ */ d(((e, t) => {
	t.exports = oe();
})), ce = /* @__PURE__ */ d(((e) => {
	var t = b(), n = se();
	function r(e) {
		for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, n = 1; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	var i = /* @__PURE__ */ new Set(), a = {};
	function o(e, t) {
		s(e, t), s(e + "Capture", t);
	}
	function s(e, t) {
		for (a[e] = t, e = 0; e < t.length; e++) i.add(t[e]);
	}
	var c = !(typeof window > "u" || window.document === void 0 || window.document.createElement === void 0), l = Object.prototype.hasOwnProperty, u = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, d = {}, f = {};
	function p(e) {
		return l.call(f, e) ? !0 : l.call(d, e) ? !1 : u.test(e) ? f[e] = !0 : (d[e] = !0, !1);
	}
	function m(e, t, n, r) {
		if (n !== null && n.type === 0) return !1;
		switch (typeof t) {
			case "function":
			case "symbol": return !0;
			case "boolean": return r ? !1 : n === null ? (e = e.toLowerCase().slice(0, 5), e !== "data-" && e !== "aria-") : !n.acceptsBooleans;
			default: return !1;
		}
	}
	function h(e, t, n, r) {
		if (t == null || m(e, t, n, r)) return !0;
		if (r) return !1;
		if (n !== null) switch (n.type) {
			case 3: return !t;
			case 4: return !1 === t;
			case 5: return isNaN(t);
			case 6: return isNaN(t) || 1 > t;
		}
		return !1;
	}
	function g(e, t, n, r, i, a, o) {
		this.acceptsBooleans = t === 2 || t === 3 || t === 4, this.attributeName = r, this.attributeNamespace = i, this.mustUseProperty = n, this.propertyName = e, this.type = t, this.sanitizeURL = a, this.removeEmptyString = o;
	}
	var _ = {};
	"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e) {
		_[e] = new g(e, 0, !1, e, null, !1, !1);
	}), [
		["acceptCharset", "accept-charset"],
		["className", "class"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"]
	].forEach(function(e) {
		var t = e[0];
		_[t] = new g(t, 1, !1, e[1], null, !1, !1);
	}), [
		"contentEditable",
		"draggable",
		"spellCheck",
		"value"
	].forEach(function(e) {
		_[e] = new g(e, 2, !1, e.toLowerCase(), null, !1, !1);
	}), [
		"autoReverse",
		"externalResourcesRequired",
		"focusable",
		"preserveAlpha"
	].forEach(function(e) {
		_[e] = new g(e, 2, !1, e, null, !1, !1);
	}), "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e) {
		_[e] = new g(e, 3, !1, e.toLowerCase(), null, !1, !1);
	}), [
		"checked",
		"multiple",
		"muted",
		"selected"
	].forEach(function(e) {
		_[e] = new g(e, 3, !0, e, null, !1, !1);
	}), ["capture", "download"].forEach(function(e) {
		_[e] = new g(e, 4, !1, e, null, !1, !1);
	}), [
		"cols",
		"rows",
		"size",
		"span"
	].forEach(function(e) {
		_[e] = new g(e, 6, !1, e, null, !1, !1);
	}), ["rowSpan", "start"].forEach(function(e) {
		_[e] = new g(e, 5, !1, e.toLowerCase(), null, !1, !1);
	});
	var v = /[\-:]([a-z])/g;
	function y(e) {
		return e[1].toUpperCase();
	}
	"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e) {
		var t = e.replace(v, y);
		_[t] = new g(t, 1, !1, e, null, !1, !1);
	}), "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e) {
		var t = e.replace(v, y);
		_[t] = new g(t, 1, !1, e, "http://www.w3.org/1999/xlink", !1, !1);
	}), [
		"xml:base",
		"xml:lang",
		"xml:space"
	].forEach(function(e) {
		var t = e.replace(v, y);
		_[t] = new g(t, 1, !1, e, "http://www.w3.org/XML/1998/namespace", !1, !1);
	}), ["tabIndex", "crossOrigin"].forEach(function(e) {
		_[e] = new g(e, 1, !1, e.toLowerCase(), null, !1, !1);
	}), _.xlinkHref = new g("xlinkHref", 1, !1, "xlink:href", "http://www.w3.org/1999/xlink", !0, !1), [
		"src",
		"href",
		"action",
		"formAction"
	].forEach(function(e) {
		_[e] = new g(e, 1, !1, e.toLowerCase(), null, !0, !0);
	});
	function x(e, t, n, r) {
		var i = _.hasOwnProperty(t) ? _[t] : null;
		(i === null ? r || !(2 < t.length) || t[0] !== "o" && t[0] !== "O" || t[1] !== "n" && t[1] !== "N" : i.type !== 0) && (h(t, n, i, r) && (n = null), r || i === null ? p(t) && (n === null ? e.removeAttribute(t) : e.setAttribute(t, "" + n)) : i.mustUseProperty ? e[i.propertyName] = n === null ? i.type !== 3 && "" : n : (t = i.attributeName, r = i.attributeNamespace, n === null ? e.removeAttribute(t) : (i = i.type, n = i === 3 || i === 4 && !0 === n ? "" : "" + n, r ? e.setAttributeNS(r, t, n) : e.setAttribute(t, n))));
	}
	var S = t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, C = Symbol.for("react.element"), w = Symbol.for("react.portal"), T = Symbol.for("react.fragment"), E = Symbol.for("react.strict_mode"), ee = Symbol.for("react.profiler"), te = Symbol.for("react.provider"), ne = Symbol.for("react.context"), re = Symbol.for("react.forward_ref"), ie = Symbol.for("react.suspense"), ae = Symbol.for("react.suspense_list"), oe = Symbol.for("react.memo"), ce = Symbol.for("react.lazy"), le = Symbol.for("react.offscreen"), ue = Symbol.iterator;
	function de(e) {
		return typeof e != "object" || !e ? null : (e = ue && e[ue] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var D = Object.assign, fe;
	function pe(e) {
		if (fe === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			fe = t && t[1] || "";
		}
		return "\n" + fe + e;
	}
	var me = !1;
	function he(e, t) {
		if (!e || me) return "";
		me = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			if (t) {
				if (t = function() {
					throw Error();
				}, Object.defineProperty(t.prototype, "props", { set: function() {
					throw Error();
				} }), typeof Reflect == "object" && Reflect.construct) {
					try {
						Reflect.construct(t, []);
					} catch (e) {
						var r = e;
					}
					Reflect.construct(e, [], t);
				} else {
					try {
						t.call();
					} catch (e) {
						r = e;
					}
					e.call(t.prototype);
				}
			} else {
				try {
					throw Error();
				} catch (e) {
					r = e;
				}
				e();
			}
		} catch (t) {
			if (t && r && typeof t.stack == "string") {
				for (var i = t.stack.split("\n"), a = r.stack.split("\n"), o = i.length - 1, s = a.length - 1; 1 <= o && 0 <= s && i[o] !== a[s];) s--;
				for (; 1 <= o && 0 <= s; o--, s--) if (i[o] !== a[s]) {
					if (o !== 1 || s !== 1) do
						if (o--, s--, 0 > s || i[o] !== a[s]) {
							var c = "\n" + i[o].replace(" at new ", " at ");
							return e.displayName && c.includes("<anonymous>") && (c = c.replace("<anonymous>", e.displayName)), c;
						}
					while (1 <= o && 0 <= s);
					break;
				}
			}
		} finally {
			me = !1, Error.prepareStackTrace = n;
		}
		return (e = e ? e.displayName || e.name : "") ? pe(e) : "";
	}
	function ge(e) {
		switch (e.tag) {
			case 5: return pe(e.type);
			case 16: return pe("Lazy");
			case 13: return pe("Suspense");
			case 19: return pe("SuspenseList");
			case 0:
			case 2:
			case 15: return e = he(e.type, !1), e;
			case 11: return e = he(e.type.render, !1), e;
			case 1: return e = he(e.type, !0), e;
			default: return "";
		}
	}
	function _e(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case T: return "Fragment";
			case w: return "Portal";
			case ee: return "Profiler";
			case E: return "StrictMode";
			case ie: return "Suspense";
			case ae: return "SuspenseList";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case ne: return (e.displayName || "Context") + ".Consumer";
			case te: return (e._context.displayName || "Context") + ".Provider";
			case re:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case oe: return t = e.displayName || null, t === null ? _e(e.type) || "Memo" : t;
			case ce:
				t = e._payload, e = e._init;
				try {
					return _e(e(t));
				} catch {}
		}
		return null;
	}
	function ve(e) {
		var t = e.type;
		switch (e.tag) {
			case 24: return "Cache";
			case 9: return (t.displayName || "Context") + ".Consumer";
			case 10: return (t._context.displayName || "Context") + ".Provider";
			case 18: return "DehydratedFragment";
			case 11: return e = t.render, e = e.displayName || e.name || "", t.displayName || (e === "" ? "ForwardRef" : "ForwardRef(" + e + ")");
			case 7: return "Fragment";
			case 5: return t;
			case 4: return "Portal";
			case 3: return "Root";
			case 6: return "Text";
			case 16: return _e(t);
			case 8: return t === E ? "StrictMode" : "Mode";
			case 22: return "Offscreen";
			case 12: return "Profiler";
			case 21: return "Scope";
			case 13: return "Suspense";
			case 19: return "SuspenseList";
			case 25: return "TracingMarker";
			case 1:
			case 0:
			case 17:
			case 2:
			case 14:
			case 15:
				if (typeof t == "function") return t.displayName || t.name || null;
				if (typeof t == "string") return t;
		}
		return null;
	}
	function ye(e) {
		switch (typeof e) {
			case "boolean":
			case "number":
			case "string":
			case "undefined": return e;
			case "object": return e;
			default: return "";
		}
	}
	function be(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function xe(e) {
		var t = be(e) ? "checked" : "value", n = Object.getOwnPropertyDescriptor(e.constructor.prototype, t), r = "" + e[t];
		if (!e.hasOwnProperty(t) && n !== void 0 && typeof n.get == "function" && typeof n.set == "function") {
			var i = n.get, a = n.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					r = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: n.enumerable }), {
				getValue: function() {
					return r;
				},
				setValue: function(e) {
					r = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function Se(e) {
		e._valueTracker ||= xe(e);
	}
	function Ce(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = be(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	function we(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	function Te(e, t) {
		var n = t.checked;
		return D({}, t, {
			defaultChecked: void 0,
			defaultValue: void 0,
			value: void 0,
			checked: n ?? e._wrapperState.initialChecked
		});
	}
	function Ee(e, t) {
		var n = t.defaultValue == null ? "" : t.defaultValue, r = t.checked == null ? t.defaultChecked : t.checked;
		n = ye(t.value == null ? n : t.value), e._wrapperState = {
			initialChecked: r,
			initialValue: n,
			controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null
		};
	}
	function De(e, t) {
		t = t.checked, t != null && x(e, "checked", t, !1);
	}
	function Oe(e, t) {
		De(e, t);
		var n = ye(t.value), r = t.type;
		if (n != null) r === "number" ? (n === 0 && e.value === "" || e.value != n) && (e.value = "" + n) : e.value !== "" + n && (e.value = "" + n);
		else if (r === "submit" || r === "reset") {
			e.removeAttribute("value");
			return;
		}
		t.hasOwnProperty("value") ? Ae(e, t.type, n) : t.hasOwnProperty("defaultValue") && Ae(e, t.type, ye(t.defaultValue)), t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked);
	}
	function ke(e, t, n) {
		if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
			var r = t.type;
			if (!(r !== "submit" && r !== "reset" || t.value !== void 0 && t.value !== null)) return;
			t = "" + e._wrapperState.initialValue, n || t === e.value || (e.value = t), e.defaultValue = t;
		}
		n = e.name, n !== "" && (e.name = ""), e.defaultChecked = !!e._wrapperState.initialChecked, n !== "" && (e.name = n);
	}
	function Ae(e, t, n) {
		(t !== "number" || we(e.ownerDocument) !== e) && (n == null ? e.defaultValue = "" + e._wrapperState.initialValue : e.defaultValue !== "" + n && (e.defaultValue = "" + n));
	}
	var je = Array.isArray;
	function Me(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + ye(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function Ne(e, t) {
		if (t.dangerouslySetInnerHTML != null) throw Error(r(91));
		return D({}, t, {
			value: void 0,
			defaultValue: void 0,
			children: "" + e._wrapperState.initialValue
		});
	}
	function Pe(e, t) {
		var n = t.value;
		if (n == null) {
			if (n = t.children, t = t.defaultValue, n != null) {
				if (t != null) throw Error(r(92));
				if (je(n)) {
					if (1 < n.length) throw Error(r(93));
					n = n[0];
				}
				t = n;
			}
			t ??= "", n = t;
		}
		e._wrapperState = { initialValue: ye(n) };
	}
	function Fe(e, t) {
		var n = ye(t.value), r = ye(t.defaultValue);
		n != null && (n = "" + n, n !== e.value && (e.value = n), t.defaultValue == null && e.defaultValue !== n && (e.defaultValue = n)), r != null && (e.defaultValue = "" + r);
	}
	function Ie(e) {
		var t = e.textContent;
		t === e._wrapperState.initialValue && t !== "" && t !== null && (e.value = t);
	}
	function Le(e) {
		switch (e) {
			case "svg": return "http://www.w3.org/2000/svg";
			case "math": return "http://www.w3.org/1998/Math/MathML";
			default: return "http://www.w3.org/1999/xhtml";
		}
	}
	function Re(e, t) {
		return e == null || e === "http://www.w3.org/1999/xhtml" ? Le(t) : e === "http://www.w3.org/2000/svg" && t === "foreignObject" ? "http://www.w3.org/1999/xhtml" : e;
	}
	var ze, Be = function(e) {
		return typeof MSApp < "u" && MSApp.execUnsafeLocalFunction ? function(t, n, r, i) {
			MSApp.execUnsafeLocalFunction(function() {
				return e(t, n, r, i);
			});
		} : e;
	}(function(e, t) {
		if (e.namespaceURI !== "http://www.w3.org/2000/svg" || "innerHTML" in e) e.innerHTML = t;
		else {
			for (ze ||= document.createElement("div"), ze.innerHTML = "<svg>" + t.valueOf().toString() + "</svg>", t = ze.firstChild; e.firstChild;) e.removeChild(e.firstChild);
			for (; t.firstChild;) e.appendChild(t.firstChild);
		}
	});
	function Ve(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var He = {
		animationIterationCount: !0,
		aspectRatio: !0,
		borderImageOutset: !0,
		borderImageSlice: !0,
		borderImageWidth: !0,
		boxFlex: !0,
		boxFlexGroup: !0,
		boxOrdinalGroup: !0,
		columnCount: !0,
		columns: !0,
		flex: !0,
		flexGrow: !0,
		flexPositive: !0,
		flexShrink: !0,
		flexNegative: !0,
		flexOrder: !0,
		gridArea: !0,
		gridRow: !0,
		gridRowEnd: !0,
		gridRowSpan: !0,
		gridRowStart: !0,
		gridColumn: !0,
		gridColumnEnd: !0,
		gridColumnSpan: !0,
		gridColumnStart: !0,
		fontWeight: !0,
		lineClamp: !0,
		lineHeight: !0,
		opacity: !0,
		order: !0,
		orphans: !0,
		tabSize: !0,
		widows: !0,
		zIndex: !0,
		zoom: !0,
		fillOpacity: !0,
		floodOpacity: !0,
		stopOpacity: !0,
		strokeDasharray: !0,
		strokeDashoffset: !0,
		strokeMiterlimit: !0,
		strokeOpacity: !0,
		strokeWidth: !0
	}, Ue = [
		"Webkit",
		"ms",
		"Moz",
		"O"
	];
	Object.keys(He).forEach(function(e) {
		Ue.forEach(function(t) {
			t = t + e.charAt(0).toUpperCase() + e.substring(1), He[t] = He[e];
		});
	});
	function We(e, t, n) {
		return t == null || typeof t == "boolean" || t === "" ? "" : n || typeof t != "number" || t === 0 || He.hasOwnProperty(e) && He[e] ? ("" + t).trim() : t + "px";
	}
	function Ge(e, t) {
		for (var n in e = e.style, t) if (t.hasOwnProperty(n)) {
			var r = n.indexOf("--") === 0, i = We(n, t[n], r);
			n === "float" && (n = "cssFloat"), r ? e.setProperty(n, i) : e[n] = i;
		}
	}
	var Ke = D({ menuitem: !0 }, {
		area: !0,
		base: !0,
		br: !0,
		col: !0,
		embed: !0,
		hr: !0,
		img: !0,
		input: !0,
		keygen: !0,
		link: !0,
		meta: !0,
		param: !0,
		source: !0,
		track: !0,
		wbr: !0
	});
	function qe(e, t) {
		if (t) {
			if (Ke[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(r(137, e));
			if (t.dangerouslySetInnerHTML != null) {
				if (t.children != null) throw Error(r(60));
				if (typeof t.dangerouslySetInnerHTML != "object" || !("__html" in t.dangerouslySetInnerHTML)) throw Error(r(61));
			}
			if (t.style != null && typeof t.style != "object") throw Error(r(62));
		}
	}
	function Je(e, t) {
		if (e.indexOf("-") === -1) return typeof t.is == "string";
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var Ye = null;
	function Xe(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var Ze = null, Qe = null, $e = null;
	function et(e) {
		if (e = Vi(e)) {
			if (typeof Ze != "function") throw Error(r(280));
			var t = e.stateNode;
			t && (t = Ui(t), Ze(e.stateNode, e.type, t));
		}
	}
	function tt(e) {
		Qe ? $e ? $e.push(e) : $e = [e] : Qe = e;
	}
	function nt() {
		if (Qe) {
			var e = Qe, t = $e;
			if ($e = Qe = null, et(e), t) for (e = 0; e < t.length; e++) et(t[e]);
		}
	}
	function rt(e, t) {
		return e(t);
	}
	function it() {}
	var at = !1;
	function ot(e, t, n) {
		if (at) return e(t, n);
		at = !0;
		try {
			return rt(e, t, n);
		} finally {
			at = !1, (Qe !== null || $e !== null) && (it(), nt());
		}
	}
	function st(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var i = Ui(n);
		if (i === null) return null;
		n = i[t];
		a: switch (t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(i = !i.disabled) || (e = e.type, i = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !i;
				break a;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(r(231, t, typeof n));
		return n;
	}
	var ct = !1;
	if (c) try {
		var lt = {};
		Object.defineProperty(lt, "passive", { get: function() {
			ct = !0;
		} }), window.addEventListener("test", lt, lt), window.removeEventListener("test", lt, lt);
	} catch {
		ct = !1;
	}
	function ut(e, t, n, r, i, a, o, s, c) {
		var l = Array.prototype.slice.call(arguments, 3);
		try {
			t.apply(n, l);
		} catch (e) {
			this.onError(e);
		}
	}
	var dt = !1, ft = null, pt = !1, mt = null, ht = { onError: function(e) {
		dt = !0, ft = e;
	} };
	function gt(e, t, n, r, i, a, o, s, c) {
		dt = !1, ft = null, ut.apply(ht, arguments);
	}
	function _t(e, t, n, i, a, o, s, c, l) {
		if (gt.apply(this, arguments), dt) {
			if (dt) {
				var u = ft;
				dt = !1, ft = null;
			} else throw Error(r(198));
			pt || (pt = !0, mt = u);
		}
	}
	function vt(e) {
		var t = e, n = e;
		if (e.alternate) for (; t.return;) t = t.return;
		else {
			e = t;
			do
				t = e, t.flags & 4098 && (n = t.return), e = t.return;
			while (e);
		}
		return t.tag === 3 ? n : null;
	}
	function yt(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function bt(e) {
		if (vt(e) !== e) throw Error(r(188));
	}
	function xt(e) {
		var t = e.alternate;
		if (!t) {
			if (t = vt(e), t === null) throw Error(r(188));
			return t === e ? e : null;
		}
		for (var n = e, i = t;;) {
			var a = n.return;
			if (a === null) break;
			var o = a.alternate;
			if (o === null) {
				if (i = a.return, i !== null) {
					n = i;
					continue;
				}
				break;
			}
			if (a.child === o.child) {
				for (o = a.child; o;) {
					if (o === n) return bt(a), e;
					if (o === i) return bt(a), t;
					o = o.sibling;
				}
				throw Error(r(188));
			}
			if (n.return !== i.return) n = a, i = o;
			else {
				for (var s = !1, c = a.child; c;) {
					if (c === n) {
						s = !0, n = a, i = o;
						break;
					}
					if (c === i) {
						s = !0, i = a, n = o;
						break;
					}
					c = c.sibling;
				}
				if (!s) {
					for (c = o.child; c;) {
						if (c === n) {
							s = !0, n = o, i = a;
							break;
						}
						if (c === i) {
							s = !0, i = o, n = a;
							break;
						}
						c = c.sibling;
					}
					if (!s) throw Error(r(189));
				}
			}
			if (n.alternate !== i) throw Error(r(190));
		}
		if (n.tag !== 3) throw Error(r(188));
		return n.stateNode.current === n ? e : t;
	}
	function St(e) {
		return e = xt(e), e === null ? null : Ct(e);
	}
	function Ct(e) {
		if (e.tag === 5 || e.tag === 6) return e;
		for (e = e.child; e !== null;) {
			var t = Ct(e);
			if (t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	var wt = n.unstable_scheduleCallback, Tt = n.unstable_cancelCallback, Et = n.unstable_shouldYield, Dt = n.unstable_requestPaint, O = n.unstable_now, Ot = n.unstable_getCurrentPriorityLevel, kt = n.unstable_ImmediatePriority, At = n.unstable_UserBlockingPriority, k = n.unstable_NormalPriority, jt = n.unstable_LowPriority, Mt = n.unstable_IdlePriority, Nt = null, Pt = null;
	function Ft(e) {
		if (Pt && typeof Pt.onCommitFiberRoot == "function") try {
			Pt.onCommitFiberRoot(Nt, e, void 0, (e.current.flags & 128) == 128);
		} catch {}
	}
	var A = Math.clz32 ? Math.clz32 : Rt, It = Math.log, Lt = Math.LN2;
	function Rt(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (It(e) / Lt | 0) | 0;
	}
	var zt = 64, Bt = 4194304;
	function Vt(e) {
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 4194240;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
			case 67108864: return e & 130023424;
			case 134217728: return 134217728;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 1073741824: return 1073741824;
			default: return e;
		}
	}
	function Ht(e, t) {
		var n = e.pendingLanes;
		if (n === 0) return 0;
		var r = 0, i = e.suspendedLanes, a = e.pingedLanes, o = n & 268435455;
		if (o !== 0) {
			var s = o & ~i;
			s === 0 ? (a &= o, a !== 0 && (r = Vt(a))) : r = Vt(s);
		} else o = n & ~i, o === 0 ? a !== 0 && (r = Vt(a)) : r = Vt(o);
		if (r === 0) return 0;
		if (t !== 0 && t !== r && (t & i) === 0 && (i = r & -r, a = t & -t, i >= a || i === 16 && a & 4194240)) return t;
		if (r & 4 && (r |= n & 16), t = e.entangledLanes, t !== 0) for (e = e.entanglements, t &= r; 0 < t;) n = 31 - A(t), i = 1 << n, r |= e[n], t &= ~i;
		return r;
	}
	function Ut(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4: return t + 250;
			case 8:
			case 16:
			case 32:
			case 64:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
			case 67108864: return -1;
			case 134217728:
			case 268435456:
			case 536870912:
			case 1073741824: return -1;
			default: return -1;
		}
	}
	function Wt(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes; 0 < a;) {
			var o = 31 - A(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = Ut(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
	}
	function Gt(e) {
		return e = e.pendingLanes & -1073741825, e === 0 ? e & 1073741824 ? 1073741824 : 0 : e;
	}
	function Kt() {
		var e = zt;
		return zt <<= 1, !(zt & 4194240) && (zt = 64), e;
	}
	function qt(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function Jt(e, t, n) {
		e.pendingLanes |= t, t !== 536870912 && (e.suspendedLanes = 0, e.pingedLanes = 0), e = e.eventTimes, t = 31 - A(t), e[t] = n;
	}
	function Yt(e, t) {
		var n = e.pendingLanes & ~t;
		e.pendingLanes = t, e.suspendedLanes = 0, e.pingedLanes = 0, e.expiredLanes &= t, e.mutableReadLanes &= t, e.entangledLanes &= t, t = e.entanglements;
		var r = e.eventTimes;
		for (e = e.expirationTimes; 0 < n;) {
			var i = 31 - A(n), a = 1 << i;
			t[i] = 0, r[i] = -1, e[i] = -1, n &= ~a;
		}
	}
	function Xt(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - A(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	var j = 0;
	function Zt(e) {
		return e &= -e, 1 < e ? 4 < e ? e & 268435455 ? 16 : 536870912 : 4 : 1;
	}
	var Qt, $t, M, en, tn, nn = !1, rn = [], an = null, on = null, sn = null, cn = /* @__PURE__ */ new Map(), ln = /* @__PURE__ */ new Map(), un = [], dn = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
	function fn(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				an = null;
				break;
			case "dragenter":
			case "dragleave":
				on = null;
				break;
			case "mouseover":
			case "mouseout":
				sn = null;
				break;
			case "pointerover":
			case "pointerout":
				cn.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": ln.delete(t.pointerId);
		}
	}
	function N(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = Vi(t), t !== null && $t(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function pn(e, t, n, r, i) {
		switch (t) {
			case "focusin": return an = N(an, e, t, n, r, i), !0;
			case "dragenter": return on = N(on, e, t, n, r, i), !0;
			case "mouseover": return sn = N(sn, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return cn.set(a, N(cn.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, ln.set(a, N(ln.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function mn(e) {
		var t = Bi(e.target);
		if (t !== null) {
			var n = vt(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = yt(n), t !== null) {
						e.blockedOn = t, tn(e.priority, function() {
							M(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function hn(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = En(e.domEventName, e.eventSystemFlags, t[0], e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				Ye = r, n.target.dispatchEvent(r), Ye = null;
			} else return t = Vi(n), t !== null && $t(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function gn(e, t, n) {
		hn(e) && n.delete(t);
	}
	function _n() {
		nn = !1, an !== null && hn(an) && (an = null), on !== null && hn(on) && (on = null), sn !== null && hn(sn) && (sn = null), cn.forEach(gn), ln.forEach(gn);
	}
	function vn(e, t) {
		e.blockedOn === t && (e.blockedOn = null, nn || (nn = !0, n.unstable_scheduleCallback(n.unstable_NormalPriority, _n)));
	}
	function yn(e) {
		function t(t) {
			return vn(t, e);
		}
		if (0 < rn.length) {
			vn(rn[0], e);
			for (var n = 1; n < rn.length; n++) {
				var r = rn[n];
				r.blockedOn === e && (r.blockedOn = null);
			}
		}
		for (an !== null && vn(an, e), on !== null && vn(on, e), sn !== null && vn(sn, e), cn.forEach(t), ln.forEach(t), n = 0; n < un.length; n++) r = un[n], r.blockedOn === e && (r.blockedOn = null);
		for (; 0 < un.length && (n = un[0], n.blockedOn === null);) mn(n), n.blockedOn === null && un.shift();
	}
	var bn = S.ReactCurrentBatchConfig, xn = !0;
	function Sn(e, t, n, r) {
		var i = j, a = bn.transition;
		bn.transition = null;
		try {
			j = 1, wn(e, t, n, r);
		} finally {
			j = i, bn.transition = a;
		}
	}
	function Cn(e, t, n, r) {
		var i = j, a = bn.transition;
		bn.transition = null;
		try {
			j = 4, wn(e, t, n, r);
		} finally {
			j = i, bn.transition = a;
		}
	}
	function wn(e, t, n, r) {
		if (xn) {
			var i = En(e, t, n, r);
			if (i === null) fi(e, t, r, Tn, n), fn(e, r);
			else if (pn(i, e, t, n, r)) r.stopPropagation();
			else if (fn(e, r), t & 4 && -1 < dn.indexOf(e)) {
				for (; i !== null;) {
					var a = Vi(i);
					if (a !== null && Qt(a), a = En(e, t, n, r), a === null && fi(e, t, r, Tn, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else fi(e, t, r, null, n);
		}
	}
	var Tn = null;
	function En(e, t, n, r) {
		if (Tn = null, e = Xe(r), e = Bi(e), e !== null) {
			if (t = vt(e), t === null) e = null;
			else if (n = t.tag, n === 13) {
				if (e = yt(t), e !== null) return e;
				e = null;
			} else if (n === 3) {
				if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
				e = null;
			} else t !== e && (e = null);
		}
		return Tn = e, null;
	}
	function Dn(e) {
		switch (e) {
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "resize":
			case "seeked":
			case "submit":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 1;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "scroll":
			case "toggle":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 4;
			case "message": switch (Ot()) {
				case kt: return 1;
				case At: return 4;
				case k:
				case jt: return 16;
				case Mt: return 536870912;
				default: return 16;
			}
			default: return 16;
		}
	}
	var On = null, kn = null, An = null;
	function jn() {
		if (An) return An;
		var e, t = kn, n = t.length, r, i = "value" in On ? On.value : On.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return An = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function Mn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function Nn() {
		return !0;
	}
	function Pn() {
		return !1;
	}
	function Fn(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? Nn : Pn, this.isPropagationStopped = Pn, this;
		}
		return D(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Nn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Nn);
			},
			persist: function() {},
			isPersistent: Nn
		}), t;
	}
	var In = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, P = Fn(In), Ln = D({}, In, {
		view: 0,
		detail: 0
	}), Rn = Fn(Ln), zn, Bn, Vn, Hn = D({}, Ln, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: $n,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== Vn && (Vn && e.type === "mousemove" ? (zn = e.screenX - Vn.screenX, Bn = e.screenY - Vn.screenY) : Bn = zn = 0, Vn = e), zn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : Bn;
		}
	}), Un = Fn(Hn), Wn = Fn(D({}, Hn, { dataTransfer: 0 })), Gn = Fn(D({}, Ln, { relatedTarget: 0 })), Kn = Fn(D({}, In, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), qn = Fn(D({}, In, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Jn = Fn(D({}, In, { data: 0 })), Yn = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, Xn = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, Zn = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function Qn(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = Zn[e]) ? !!t[e] : !1;
	}
	function $n() {
		return Qn;
	}
	var er = Fn(D({}, Ln, {
		key: function(e) {
			if (e.key) {
				var t = Yn[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = Mn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Xn[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: $n,
		charCode: function(e) {
			return e.type === "keypress" ? Mn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? Mn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), tr = Fn(D({}, Hn, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), nr = Fn(D({}, Ln, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: $n
	})), rr = Fn(D({}, In, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), ir = Fn(D({}, Hn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), F = [
		9,
		13,
		27,
		32
	], ar = c && "CompositionEvent" in window, or = null;
	c && "documentMode" in document && (or = document.documentMode);
	var I = c && "TextEvent" in window && !or, sr = c && (!ar || or && 8 < or && 11 >= or), cr = " ", lr = !1;
	function ur(e, t) {
		switch (e) {
			case "keyup": return F.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function dr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var fr = !1;
	function pr(e, t) {
		switch (e) {
			case "compositionend": return dr(t);
			case "keypress": return t.which === 32 ? (lr = !0, cr) : null;
			case "textInput": return e = t.data, e === cr && lr ? null : e;
			default: return null;
		}
	}
	function mr(e, t) {
		if (fr) return e === "compositionend" || !ar && ur(e, t) ? (e = jn(), An = kn = On = null, fr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return sr && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var hr = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function gr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!hr[e.type] : t === "textarea";
	}
	function _r(e, t, n, r) {
		tt(r), t = mi(t, "onChange"), 0 < t.length && (n = new P("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var vr = null, yr = null;
	function L(e) {
		si(e, 0);
	}
	function br(e) {
		if (Ce(Hi(e))) return e;
	}
	function xr(e, t) {
		if (e === "change") return t;
	}
	var Sr = !1;
	if (c) {
		var Cr;
		if (c) {
			var wr = "oninput" in document;
			if (!wr) {
				var Tr = document.createElement("div");
				Tr.setAttribute("oninput", "return;"), wr = typeof Tr.oninput == "function";
			}
			Cr = wr;
		} else Cr = !1;
		Sr = Cr && (!document.documentMode || 9 < document.documentMode);
	}
	function Er() {
		vr && (vr.detachEvent("onpropertychange", Dr), yr = vr = null);
	}
	function Dr(e) {
		if (e.propertyName === "value" && br(yr)) {
			var t = [];
			_r(t, yr, e, Xe(e)), ot(L, t);
		}
	}
	function Or(e, t, n) {
		e === "focusin" ? (Er(), vr = t, yr = n, vr.attachEvent("onpropertychange", Dr)) : e === "focusout" && Er();
	}
	function kr(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return br(yr);
	}
	function Ar(e, t) {
		if (e === "click") return br(t);
	}
	function jr(e, t) {
		if (e === "input" || e === "change") return br(t);
	}
	function Mr(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var R = typeof Object.is == "function" ? Object.is : Mr;
	function Nr(e, t) {
		if (R(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!l.call(t, i) || !R(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Pr(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Fr(e, t) {
		var n = Pr(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			a: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break a;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Pr(n);
		}
	}
	function Ir(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Ir(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function Lr() {
		for (var e = window, t = we(); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = we(e.document);
		}
		return t;
	}
	function Rr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	function zr(e) {
		var t = Lr(), n = e.focusedElem, r = e.selectionRange;
		if (t !== n && n && n.ownerDocument && Ir(n.ownerDocument.documentElement, n)) {
			if (r !== null && Rr(n)) {
				if (t = r.start, e = r.end, e === void 0 && (e = t), "selectionStart" in n) n.selectionStart = t, n.selectionEnd = Math.min(e, n.value.length);
				else if (e = (t = n.ownerDocument || document) && t.defaultView || window, e.getSelection) {
					e = e.getSelection();
					var i = n.textContent.length, a = Math.min(r.start, i);
					r = r.end === void 0 ? a : Math.min(r.end, i), !e.extend && a > r && (i = r, r = a, a = i), i = Fr(n, a);
					var o = Fr(n, r);
					i && o && (e.rangeCount !== 1 || e.anchorNode !== i.node || e.anchorOffset !== i.offset || e.focusNode !== o.node || e.focusOffset !== o.offset) && (t = t.createRange(), t.setStart(i.node, i.offset), e.removeAllRanges(), a > r ? (e.addRange(t), e.extend(o.node, o.offset)) : (t.setEnd(o.node, o.offset), e.addRange(t)));
				}
			}
			for (t = [], e = n; e = e.parentNode;) e.nodeType === 1 && t.push({
				element: e,
				left: e.scrollLeft,
				top: e.scrollTop
			});
			for (typeof n.focus == "function" && n.focus(), n = 0; n < t.length; n++) e = t[n], e.element.scrollLeft = e.left, e.element.scrollTop = e.top;
		}
	}
	var Br = c && "documentMode" in document && 11 >= document.documentMode, z = null, Vr = null, Hr = null, B = !1;
	function Ur(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		B || z == null || z !== we(r) || (r = z, "selectionStart" in r && Rr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Hr && Nr(Hr, r) || (Hr = r, r = mi(Vr, "onSelect"), 0 < r.length && (t = new P("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = z)));
	}
	function Wr(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var Gr = {
		animationend: Wr("Animation", "AnimationEnd"),
		animationiteration: Wr("Animation", "AnimationIteration"),
		animationstart: Wr("Animation", "AnimationStart"),
		transitionend: Wr("Transition", "TransitionEnd")
	}, Kr = {}, qr = {};
	c && (qr = document.createElement("div").style, "AnimationEvent" in window || (delete Gr.animationend.animation, delete Gr.animationiteration.animation, delete Gr.animationstart.animation), "TransitionEvent" in window || delete Gr.transitionend.transition);
	function Jr(e) {
		if (Kr[e]) return Kr[e];
		if (!Gr[e]) return e;
		var t = Gr[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in qr) return Kr[e] = t[n];
		return e;
	}
	var Yr = Jr("animationend"), Xr = Jr("animationiteration"), Zr = Jr("animationstart"), Qr = Jr("transitionend"), $r = /* @__PURE__ */ new Map(), ei = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	function ti(e, t) {
		$r.set(e, t), o(t, [e]);
	}
	for (var ni = 0; ni < ei.length; ni++) {
		var ri = ei[ni];
		ti(ri.toLowerCase(), "on" + (ri[0].toUpperCase() + ri.slice(1)));
	}
	ti(Yr, "onAnimationEnd"), ti(Xr, "onAnimationIteration"), ti(Zr, "onAnimationStart"), ti("dblclick", "onDoubleClick"), ti("focusin", "onFocus"), ti("focusout", "onBlur"), ti(Qr, "onTransitionEnd"), s("onMouseEnter", ["mouseout", "mouseover"]), s("onMouseLeave", ["mouseout", "mouseover"]), s("onPointerEnter", ["pointerout", "pointerover"]), s("onPointerLeave", ["pointerout", "pointerover"]), o("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), o("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), o("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), o("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), o("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), o("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var ii = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), ai = new Set("cancel close invalid load scroll toggle".split(" ").concat(ii));
	function oi(e, t, n) {
		var r = e.type || "unknown-event";
		e.currentTarget = n, _t(r, t, void 0, e), e.currentTarget = null;
	}
	function si(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			a: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break a;
					oi(i, s, l), a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break a;
					oi(i, s, l), a = c;
				}
			}
		}
		if (pt) throw e = mt, pt = !1, mt = null, e;
	}
	function V(e, t) {
		var n = t[Li];
		n === void 0 && (n = t[Li] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (di(t, e, 2, !1), n.add(r));
	}
	function ci(e, t, n) {
		var r = 0;
		t && (r |= 4), di(n, e, r, t);
	}
	var li = "_reactListening" + Math.random().toString(36).slice(2);
	function ui(e) {
		if (!e[li]) {
			e[li] = !0, i.forEach(function(t) {
				t !== "selectionchange" && (ai.has(t) || ci(t, !1, e), ci(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[li] || (t[li] = !0, ci("selectionchange", !1, t));
		}
	}
	function di(e, t, n, r) {
		switch (Dn(t)) {
			case 1:
				var i = Sn;
				break;
			case 4:
				i = Cn;
				break;
			default: i = wn;
		}
		n = i.bind(null, t, n, e), i = void 0, !ct || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function fi(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) a: for (;;) {
			if (r === null) return;
			var o = r.tag;
			if (o === 3 || o === 4) {
				var s = r.stateNode.containerInfo;
				if (s === i || s.nodeType === 8 && s.parentNode === i) break;
				if (o === 4) for (o = r.return; o !== null;) {
					var c = o.tag;
					if ((c === 3 || c === 4) && (c = o.stateNode.containerInfo, c === i || c.nodeType === 8 && c.parentNode === i)) return;
					o = o.return;
				}
				for (; s !== null;) {
					if (o = Bi(s), o === null) return;
					if (c = o.tag, c === 5 || c === 6) {
						r = a = o;
						continue a;
					}
					s = s.parentNode;
				}
			}
			r = r.return;
		}
		ot(function() {
			var r = a, i = Xe(n), o = [];
			a: {
				var s = $r.get(e);
				if (s !== void 0) {
					var c = P, l = e;
					switch (e) {
						case "keypress": if (Mn(n) === 0) break a;
						case "keydown":
						case "keyup":
							c = er;
							break;
						case "focusin":
							l = "focus", c = Gn;
							break;
						case "focusout":
							l = "blur", c = Gn;
							break;
						case "beforeblur":
						case "afterblur":
							c = Gn;
							break;
						case "click": if (n.button === 2) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							c = Un;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							c = Wn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							c = nr;
							break;
						case Yr:
						case Xr:
						case Zr:
							c = Kn;
							break;
						case Qr:
							c = rr;
							break;
						case "scroll":
							c = Rn;
							break;
						case "wheel":
							c = ir;
							break;
						case "copy":
						case "cut":
						case "paste":
							c = qn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup": c = tr;
					}
					var u = !!(t & 4), d = !u && e === "scroll", f = u ? s === null ? null : s + "Capture" : s;
					u = [];
					for (var p = r, m; p !== null;) {
						m = p;
						var h = m.stateNode;
						if (m.tag === 5 && h !== null && (m = h, f !== null && (h = st(p, f), h != null && u.push(pi(p, h, m)))), d) break;
						p = p.return;
					}
					0 < u.length && (s = new c(s, l, null, n, i), o.push({
						event: s,
						listeners: u
					}));
				}
			}
			if (!(t & 7)) {
				a: {
					if (s = e === "mouseover" || e === "pointerover", c = e === "mouseout" || e === "pointerout", s && n !== Ye && (l = n.relatedTarget || n.fromElement) && (Bi(l) || l[Ii])) break a;
					if ((c || s) && (s = i.window === i ? i : (s = i.ownerDocument) ? s.defaultView || s.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, l = l ? Bi(l) : null, l !== null && (d = vt(l), l !== d || l.tag !== 5 && l.tag !== 6) && (l = null)) : (c = null, l = r), c !== l)) {
						if (u = Un, h = "onMouseLeave", f = "onMouseEnter", p = "mouse", (e === "pointerout" || e === "pointerover") && (u = tr, h = "onPointerLeave", f = "onPointerEnter", p = "pointer"), d = c == null ? s : Hi(c), m = l == null ? s : Hi(l), s = new u(h, p + "leave", c, n, i), s.target = d, s.relatedTarget = m, h = null, Bi(i) === r && (u = new u(f, p + "enter", l, n, i), u.target = m, u.relatedTarget = d, h = u), d = h, c && l) b: {
							for (u = c, f = l, p = 0, m = u; m; m = hi(m)) p++;
							for (m = 0, h = f; h; h = hi(h)) m++;
							for (; 0 < p - m;) u = hi(u), p--;
							for (; 0 < m - p;) f = hi(f), m--;
							for (; p--;) {
								if (u === f || f !== null && u === f.alternate) break b;
								u = hi(u), f = hi(f);
							}
							u = null;
						}
						else u = null;
						c !== null && gi(o, s, c, u, !1), l !== null && d !== null && gi(o, d, l, u, !0);
					}
				}
				a: {
					if (s = r ? Hi(r) : window, c = s.nodeName && s.nodeName.toLowerCase(), c === "select" || c === "input" && s.type === "file") var g = xr;
					else if (gr(s)) {
						if (Sr) g = jr;
						else {
							g = kr;
							var _ = Or;
						}
					} else (c = s.nodeName) && c.toLowerCase() === "input" && (s.type === "checkbox" || s.type === "radio") && (g = Ar);
					if (g &&= g(e, r)) {
						_r(o, g, n, i);
						break a;
					}
					_ && _(e, s, r), e === "focusout" && (_ = s._wrapperState) && _.controlled && s.type === "number" && Ae(s, "number", s.value);
				}
				switch (_ = r ? Hi(r) : window, e) {
					case "focusin":
						(gr(_) || _.contentEditable === "true") && (z = _, Vr = r, Hr = null);
						break;
					case "focusout":
						Hr = Vr = z = null;
						break;
					case "mousedown":
						B = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						B = !1, Ur(o, n, i);
						break;
					case "selectionchange": if (Br) break;
					case "keydown":
					case "keyup": Ur(o, n, i);
				}
				var v;
				if (ar) b: {
					switch (e) {
						case "compositionstart":
							var y = "onCompositionStart";
							break b;
						case "compositionend":
							y = "onCompositionEnd";
							break b;
						case "compositionupdate":
							y = "onCompositionUpdate";
							break b;
					}
					y = void 0;
				}
				else fr ? ur(e, n) && (y = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (y = "onCompositionStart");
				y && (sr && n.locale !== "ko" && (fr || y !== "onCompositionStart" ? y === "onCompositionEnd" && fr && (v = jn()) : (On = i, kn = "value" in On ? On.value : On.textContent, fr = !0)), _ = mi(r, y), 0 < _.length && (y = new Jn(y, e, null, n, i), o.push({
					event: y,
					listeners: _
				}), v ? y.data = v : (v = dr(n), v !== null && (y.data = v)))), (v = I ? pr(e, n) : mr(e, n)) && (r = mi(r, "onBeforeInput"), 0 < r.length && (i = new Jn("onBeforeInput", "beforeinput", null, n, i), o.push({
					event: i,
					listeners: r
				}), i.data = v));
			}
			si(o, t);
		});
	}
	function pi(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function mi(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			i.tag === 5 && a !== null && (i = a, a = st(e, n), a != null && r.unshift(pi(e, a, i)), a = st(e, t), a != null && r.push(pi(e, a, i))), e = e.return;
		}
		return r;
	}
	function hi(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5);
		return e || null;
	}
	function gi(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (c !== null && c === r) break;
			s.tag === 5 && l !== null && (s = l, i ? (c = st(n, a), c != null && o.unshift(pi(n, c, s))) : i || (c = st(n, a), c != null && o.push(pi(n, c, s)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var _i = /\r\n?/g, vi = /\u0000|\uFFFD/g;
	function yi(e) {
		return (typeof e == "string" ? e : "" + e).replace(_i, "\n").replace(vi, "");
	}
	function bi(e, t, n) {
		if (t = yi(t), yi(e) !== t && n) throw Error(r(425));
	}
	function xi() {}
	var Si = null, Ci = null;
	function wi(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var Ti = typeof setTimeout == "function" ? setTimeout : void 0, Ei = typeof clearTimeout == "function" ? clearTimeout : void 0, Di = typeof Promise == "function" ? Promise : void 0, Oi = typeof queueMicrotask == "function" ? queueMicrotask : Di === void 0 ? Ti : function(e) {
		return Di.resolve(null).then(e).catch(ki);
	};
	function ki(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function Ai(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$") {
					if (r === 0) {
						e.removeChild(i), yn(t);
						return;
					}
					r--;
				} else n !== "$" && n !== "$?" && n !== "$!" || r++;
			}
			n = i;
		} while (n);
		yn(t);
	}
	function ji(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?") break;
				if (t === "/$") return null;
			}
		}
		return e;
	}
	function Mi(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?") {
					if (t === 0) return e;
					t--;
				} else n === "/$" && t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	var Ni = Math.random().toString(36).slice(2), Pi = "__reactFiber$" + Ni, Fi = "__reactProps$" + Ni, Ii = "__reactContainer$" + Ni, Li = "__reactEvents$" + Ni, Ri = "__reactListeners$" + Ni, zi = "__reactHandles$" + Ni;
	function Bi(e) {
		var t = e[Pi];
		if (t) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[Ii] || n[Pi]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = Mi(e); e !== null;) {
					if (n = e[Pi]) return n;
					e = Mi(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function Vi(e) {
		return e = e[Pi] || e[Ii], !e || e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3 ? null : e;
	}
	function Hi(e) {
		if (e.tag === 5 || e.tag === 6) return e.stateNode;
		throw Error(r(33));
	}
	function Ui(e) {
		return e[Fi] || null;
	}
	var Wi = [], Gi = -1;
	function Ki(e) {
		return { current: e };
	}
	function H(e) {
		0 > Gi || (e.current = Wi[Gi], Wi[Gi] = null, Gi--);
	}
	function U(e, t) {
		Gi++, Wi[Gi] = e.current, e.current = t;
	}
	var qi = {}, Ji = Ki(qi), Yi = Ki(!1), Xi = qi;
	function Zi(e, t) {
		var n = e.type.contextTypes;
		if (!n) return qi;
		var r = e.stateNode;
		if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
		var i = {}, a;
		for (a in n) i[a] = t[a];
		return r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = t, e.__reactInternalMemoizedMaskedChildContext = i), i;
	}
	function Qi(e) {
		return e = e.childContextTypes, e != null;
	}
	function $i() {
		H(Yi), H(Ji);
	}
	function ea(e, t, n) {
		if (Ji.current !== qi) throw Error(r(168));
		U(Ji, t), U(Yi, n);
	}
	function ta(e, t, n) {
		var i = e.stateNode;
		if (t = t.childContextTypes, typeof i.getChildContext != "function") return n;
		for (var a in i = i.getChildContext(), i) if (!(a in t)) throw Error(r(108, ve(e) || "Unknown", a));
		return D({}, n, i);
	}
	function na(e) {
		return e = (e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext || qi, Xi = Ji.current, U(Ji, e), U(Yi, Yi.current), !0;
	}
	function ra(e, t, n) {
		var i = e.stateNode;
		if (!i) throw Error(r(169));
		n ? (e = ta(e, t, Xi), i.__reactInternalMemoizedMergedChildContext = e, H(Yi), H(Ji), U(Ji, e)) : H(Yi), U(Yi, n);
	}
	var ia = null, aa = !1, oa = !1;
	function sa(e) {
		ia === null ? ia = [e] : ia.push(e);
	}
	function ca(e) {
		aa = !0, sa(e);
	}
	function la() {
		if (!oa && ia !== null) {
			oa = !0;
			var e = 0, t = j;
			try {
				var n = ia;
				for (j = 1; e < n.length; e++) {
					var r = n[e];
					do
						r = r(!0);
					while (r !== null);
				}
				ia = null, aa = !1;
			} catch (t) {
				throw ia !== null && (ia = ia.slice(e + 1)), wt(kt, la), t;
			} finally {
				j = t, oa = !1;
			}
		}
		return null;
	}
	var ua = [], da = 0, fa = null, pa = 0, ma = [], ha = 0, ga = null, _a = 1, va = "";
	function ya(e, t) {
		ua[da++] = pa, ua[da++] = fa, fa = e, pa = t;
	}
	function ba(e, t, n) {
		ma[ha++] = _a, ma[ha++] = va, ma[ha++] = ga, ga = e;
		var r = _a;
		e = va;
		var i = 32 - A(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - A(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, _a = 1 << 32 - A(t) + i | n << i | r, va = a + e;
		} else _a = 1 << a | n << i | r, va = e;
	}
	function xa(e) {
		e.return !== null && (ya(e, 1), ba(e, 1, 0));
	}
	function Sa(e) {
		for (; e === fa;) fa = ua[--da], ua[da] = null, pa = ua[--da], ua[da] = null;
		for (; e === ga;) ga = ma[--ha], ma[ha] = null, va = ma[--ha], ma[ha] = null, _a = ma[--ha], ma[ha] = null;
	}
	var Ca = null, wa = null, W = !1, Ta = null;
	function Ea(e, t) {
		var n = ql(5, null, null, 0);
		n.elementType = "DELETED", n.stateNode = t, n.return = e, t = e.deletions, t === null ? (e.deletions = [n], e.flags |= 16) : t.push(n);
	}
	function Da(e, t) {
		switch (e.tag) {
			case 5:
				var n = e.type;
				return t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t, t !== null && (e.stateNode = t, Ca = e, wa = ji(t.firstChild), !0);
			case 6: return t = e.pendingProps === "" || t.nodeType !== 3 ? null : t, t !== null && (e.stateNode = t, Ca = e, wa = null, !0);
			case 13: return t = t.nodeType === 8 ? t : null, t !== null && (n = ga === null ? null : {
				id: _a,
				overflow: va
			}, e.memoizedState = {
				dehydrated: t,
				treeContext: n,
				retryLane: 1073741824
			}, n = ql(18, null, null, 0), n.stateNode = t, n.return = e, e.child = n, Ca = e, wa = null, !0);
			default: return !1;
		}
	}
	function Oa(e) {
		return !!(e.mode & 1) && !(e.flags & 128);
	}
	function ka(e) {
		if (W) {
			var t = wa;
			if (t) {
				var n = t;
				if (!Da(e, t)) {
					if (Oa(e)) throw Error(r(418));
					t = ji(n.nextSibling);
					var i = Ca;
					t && Da(e, t) ? Ea(i, n) : (e.flags = e.flags & -4097 | 2, W = !1, Ca = e);
				}
			} else {
				if (Oa(e)) throw Error(r(418));
				e.flags = e.flags & -4097 | 2, W = !1, Ca = e;
			}
		}
	}
	function Aa(e) {
		for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13;) e = e.return;
		Ca = e;
	}
	function ja(e) {
		if (e !== Ca) return !1;
		if (!W) return Aa(e), W = !0, !1;
		var t;
		if ((t = e.tag !== 3) && !(t = e.tag !== 5) && (t = e.type, t = t !== "head" && t !== "body" && !wi(e.type, e.memoizedProps)), t &&= wa) {
			if (Oa(e)) throw Ma(), Error(r(418));
			for (; t;) Ea(e, t), t = ji(t.nextSibling);
		}
		if (Aa(e), e.tag === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(r(317));
			a: {
				for (e = e.nextSibling, t = 0; e;) {
					if (e.nodeType === 8) {
						var n = e.data;
						if (n === "/$") {
							if (t === 0) {
								wa = ji(e.nextSibling);
								break a;
							}
							t--;
						} else n !== "$" && n !== "$!" && n !== "$?" || t++;
					}
					e = e.nextSibling;
				}
				wa = null;
			}
		} else wa = Ca ? ji(e.stateNode.nextSibling) : null;
		return !0;
	}
	function Ma() {
		for (var e = wa; e;) e = ji(e.nextSibling);
	}
	function Na() {
		wa = Ca = null, W = !1;
	}
	function Pa(e) {
		Ta === null ? Ta = [e] : Ta.push(e);
	}
	var Fa = S.ReactCurrentBatchConfig;
	function Ia(e, t) {
		if (e && e.defaultProps) {
			for (var n in t = D({}, t), e = e.defaultProps, e) t[n] === void 0 && (t[n] = e[n]);
			return t;
		}
		return t;
	}
	var La = Ki(null), Ra = null, za = null, Ba = null;
	function Va() {
		Ba = za = Ra = null;
	}
	function Ha(e) {
		var t = La.current;
		H(La), e._currentValue = t;
	}
	function Ua(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function Wa(e, t) {
		Ra = e, Ba = za = null, e = e.dependencies, e !== null && e.firstContext !== null && ((e.lanes & t) !== 0 && (Is = !0), e.firstContext = null);
	}
	function Ga(e) {
		var t = e._currentValue;
		if (Ba !== e) {
			if (e = {
				context: e,
				memoizedValue: t,
				next: null
			}, za === null) {
				if (Ra === null) throw Error(r(308));
				za = e, Ra.dependencies = {
					lanes: 0,
					firstContext: e
				};
			} else za = za.next = e;
		}
		return t;
	}
	var Ka = null;
	function qa(e) {
		Ka === null ? Ka = [e] : Ka.push(e);
	}
	function Ja(e, t, n, r) {
		var i = t.interleaved;
		return i === null ? (n.next = n, qa(t)) : (n.next = i.next, i.next = n), t.interleaved = n, Ya(e, r);
	}
	function Ya(e, t) {
		e.lanes |= t;
		var n = e.alternate;
		for (n !== null && (n.lanes |= t), n = e, e = e.return; e !== null;) e.childLanes |= t, n = e.alternate, n !== null && (n.childLanes |= t), n = e, e = e.return;
		return n.tag === 3 ? n.stateNode : null;
	}
	var Xa = !1;
	function Za(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				interleaved: null,
				lanes: 0
			},
			effects: null
		};
	}
	function Qa(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			effects: e.effects
		});
	}
	function $a(e, t) {
		return {
			eventTime: e,
			lane: t,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function eo(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, X & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, Ya(e, n);
		}
		return i = r.interleaved, i === null ? (t.next = t, qa(r)) : (t.next = i.next, i.next = t), r.interleaved = t, Ya(e, n);
	}
	function to(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194240)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, Xt(e, n);
		}
	}
	function no(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						eventTime: n.eventTime,
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: n.callback,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				effects: r.effects
			}, e.updateQueue = n;
			return;
		}
		e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	function ro(e, t, n, r) {
		var i = e.updateQueue;
		Xa = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane, p = s.eventTime;
				if ((r & f) === f) {
					u !== null && (u = u.next = {
						eventTime: p,
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: s.callback,
						next: null
					});
					a: {
						var m = e, h = s;
						switch (f = t, p = n, h.tag) {
							case 1:
								if (m = h.payload, typeof m == "function") {
									d = m.call(p, d, f);
									break a;
								}
								d = m;
								break a;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = h.payload, f = typeof m == "function" ? m.call(p, d, f) : m, f == null) break a;
								d = D({}, d, f);
								break a;
							case 2: Xa = !0;
						}
					}
					s.callback !== null && s.lane !== 0 && (e.flags |= 64, f = i.effects, f === null ? i.effects = [s] : f.push(s));
				} else p = {
					eventTime: p,
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					f = s, s = f.next, f.next = null, i.lastBaseUpdate = f, i.shared.pending = null;
				}
			} while (1);
			if (u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, t = i.shared.interleaved, t !== null) {
				i = t;
				do
					o |= i.lane, i = i.next;
				while (i !== t);
			} else a === null && (i.shared.lanes = 0);
			Xc |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function io(e, t, n) {
		if (e = t.effects, t.effects = null, e !== null) for (t = 0; t < e.length; t++) {
			var i = e[t], a = i.callback;
			if (a !== null) {
				if (i.callback = null, i = n, typeof a != "function") throw Error(r(191, a));
				a.call(i);
			}
		}
	}
	var ao = new t.Component().refs;
	function oo(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : D({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var so = {
		isMounted: function(e) {
			return (e = e._reactInternals) ? vt(e) === e : !1;
		},
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = ml(), i = hl(e), a = $a(r, i);
			a.payload = t, n != null && (a.callback = n), t = eo(e, a, i), t !== null && (gl(t, e, i, r), to(t, e, i));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = ml(), i = hl(e), a = $a(r, i);
			a.tag = 1, a.payload = t, n != null && (a.callback = n), t = eo(e, a, i), t !== null && (gl(t, e, i, r), to(t, e, i));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = ml(), r = hl(e), i = $a(n, r);
			i.tag = 2, t != null && (i.callback = t), t = eo(e, i, r), t !== null && (gl(t, e, r, n), to(t, e, r));
		}
	};
	function co(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Nr(n, r) || !Nr(i, a) : !0;
	}
	function lo(e, t, n) {
		var r = !1, i = qi, a = t.contextType;
		return typeof a == "object" && a ? a = Ga(a) : (i = Qi(t) ? Xi : Ji.current, r = t.contextTypes, a = (r = r != null) ? Zi(e, i) : qi), t = new t(n, a), e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null, t.updater = so, e.stateNode = t, t._reactInternals = e, r && (e = e.stateNode, e.__reactInternalMemoizedUnmaskedChildContext = i, e.__reactInternalMemoizedMaskedChildContext = a), t;
	}
	function uo(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && so.enqueueReplaceState(t, t.state, null);
	}
	function fo(e, t, n, r) {
		var i = e.stateNode;
		i.props = n, i.state = e.memoizedState, i.refs = ao, Za(e);
		var a = t.contextType;
		typeof a == "object" && a ? i.context = Ga(a) : (a = Qi(t) ? Xi : Ji.current, i.context = Zi(e, a)), i.state = e.memoizedState, a = t.getDerivedStateFromProps, typeof a == "function" && (oo(e, t, a, n), i.state = e.memoizedState), typeof t.getDerivedStateFromProps == "function" || typeof i.getSnapshotBeforeUpdate == "function" || typeof i.UNSAFE_componentWillMount != "function" && typeof i.componentWillMount != "function" || (t = i.state, typeof i.componentWillMount == "function" && i.componentWillMount(), typeof i.UNSAFE_componentWillMount == "function" && i.UNSAFE_componentWillMount(), t !== i.state && so.enqueueReplaceState(i, i.state, null), ro(e, n, i, r), i.state = e.memoizedState), typeof i.componentDidMount == "function" && (e.flags |= 4194308);
	}
	function po(e, t, n) {
		if (e = n.ref, e !== null && typeof e != "function" && typeof e != "object") {
			if (n._owner) {
				if (n = n._owner, n) {
					if (n.tag !== 1) throw Error(r(309));
					var i = n.stateNode;
				}
				if (!i) throw Error(r(147, e));
				var a = i, o = "" + e;
				return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === o ? t.ref : (t = function(e) {
					var t = a.refs;
					t === ao && (t = a.refs = {}), e === null ? delete t[o] : t[o] = e;
				}, t._stringRef = o, t);
			}
			if (typeof e != "string") throw Error(r(284));
			if (!n._owner) throw Error(r(290, e));
		}
		return e;
	}
	function mo(e, t) {
		throw e = Object.prototype.toString.call(t), Error(r(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e));
	}
	function ho(e) {
		var t = e._init;
		return t(e._payload);
	}
	function go(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function i(e, t) {
			for (e = /* @__PURE__ */ new Map(); t !== null;) t.key === null ? e.set(t.index, t) : e.set(t.key, t), t = t.sibling;
			return e;
		}
		function a(e, t) {
			return e = Xl(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 2, n) : (r = r.index, r < n ? (t.flags |= 2, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 2), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = eu(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === T ? d(e, t, n.props.children, r, n.key) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === ce && ho(i) === t.type) ? (r = a(t, n.props), r.ref = po(e, t, n), r.return = e, r) : (r = Zl(n.type, n.key, n.props, null, e.mode, r), r.ref = po(e, t, n), r.return = e, r);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = tu(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = Ql(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number") return t = eu("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case C: return n = Zl(t.type, t.key, t.props, null, e.mode, n), n.ref = po(e, null, t), n.return = e, n;
					case w: return t = tu(t, e.mode, n), t.return = e, t;
					case ce:
						var r = t._init;
						return f(e, r(t._payload), n);
				}
				if (je(t) || de(t)) return t = Ql(t, e.mode, n, null), t.return = e, t;
				mo(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case C: return n.key === i ? l(e, t, n, r) : null;
					case w: return n.key === i ? u(e, t, n, r) : null;
					case ce: return i = n._init, p(e, t, i(n._payload), r);
				}
				if (je(n) || de(n)) return i === null ? d(e, t, n, r, null) : null;
				mo(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case C: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case w: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case ce:
						var a = r._init;
						return m(e, t, n, a(r._payload), i);
				}
				if (je(r) || de(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				mo(t, r);
			}
			return null;
		}
		function h(r, a, s, c) {
			for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
				d.index > h ? (g = d, d = null) : g = d.sibling;
				var _ = p(r, d, s[h], c);
				if (_ === null) {
					d === null && (d = g);
					break;
				}
				e && d && _.alternate === null && t(r, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
			}
			if (h === s.length) return n(r, d), W && ya(r, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(r, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return W && ya(r, h), l;
			}
			for (d = i(r, d); h < s.length; h++) g = m(d, r, h, s[h], c), g !== null && (e && g.alternate !== null && d.delete(g.key === null ? h : g.key), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(r, e);
			}), W && ya(r, h), l;
		}
		function g(a, s, c, l) {
			var u = de(c);
			if (typeof u != "function") throw Error(r(150));
			if (c = u.call(c), c == null) throw Error(r(151));
			for (var d = u = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
				h.index > g ? (_ = h, h = null) : _ = h.sibling;
				var y = p(a, h, v.value, l);
				if (y === null) {
					h === null && (h = _);
					break;
				}
				e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
			}
			if (v.done) return n(a, h), W && ya(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return W && ya(a, g), u;
			}
			for (h = i(a, h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && v.alternate !== null && h.delete(v.key === null ? g : v.key), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), W && ya(a, g), u;
		}
		function _(e, r, i, o) {
			if (typeof i == "object" && i && i.type === T && i.key === null && (i = i.props.children), typeof i == "object" && i) {
				switch (i.$$typeof) {
					case C:
						a: {
							for (var c = i.key, l = r; l !== null;) {
								if (l.key === c) {
									if (c = i.type, c === T) {
										if (l.tag === 7) {
											n(e, l.sibling), r = a(l, i.props.children), r.return = e, e = r;
											break a;
										}
									} else if (l.elementType === c || typeof c == "object" && c && c.$$typeof === ce && ho(c) === l.type) {
										n(e, l.sibling), r = a(l, i.props), r.ref = po(e, l, i), r.return = e, e = r;
										break a;
									}
									n(e, l);
									break;
								}
								t(e, l), l = l.sibling;
							}
							i.type === T ? (r = Ql(i.props.children, e.mode, o, i.key), r.return = e, e = r) : (o = Zl(i.type, i.key, i.props, null, e.mode, o), o.ref = po(e, r, i), o.return = e, e = o);
						}
						return s(e);
					case w:
						a: {
							for (l = i.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === i.containerInfo && r.stateNode.implementation === i.implementation) {
										n(e, r.sibling), r = a(r, i.children || []), r.return = e, e = r;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							r = tu(i, e.mode, o), r.return = e, e = r;
						}
						return s(e);
					case ce: return l = i._init, _(e, r, l(i._payload), o);
				}
				if (je(i)) return h(e, r, i, o);
				if (de(i)) return g(e, r, i, o);
				mo(e, i);
			}
			return typeof i == "string" && i !== "" || typeof i == "number" ? (i = "" + i, r !== null && r.tag === 6 ? (n(e, r.sibling), r = a(r, i), r.return = e, e = r) : (n(e, r), r = eu(i, e.mode, o), r.return = e, e = r), s(e)) : n(e, r);
		}
		return _;
	}
	var _o = go(!0), vo = go(!1), yo = {}, bo = Ki(yo), xo = Ki(yo), So = Ki(yo);
	function Co(e) {
		if (e === yo) throw Error(r(174));
		return e;
	}
	function wo(e, t) {
		switch (U(So, t), U(xo, e), U(bo, yo), e = t.nodeType, e) {
			case 9:
			case 11:
				t = (t = t.documentElement) ? t.namespaceURI : Re(null, "");
				break;
			default: e = e === 8 ? t.parentNode : t, t = e.namespaceURI || null, e = e.tagName, t = Re(t, e);
		}
		H(bo), U(bo, t);
	}
	function To() {
		H(bo), H(xo), H(So);
	}
	function Eo(e) {
		Co(So.current);
		var t = Co(bo.current), n = Re(t, e.type);
		t !== n && (U(xo, e), U(bo, n));
	}
	function Do(e) {
		xo.current === e && (H(bo), H(xo));
	}
	var G = Ki(0);
	function Oo(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || n.data === "$?" || n.data === "$!")) return t;
			} else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var ko = [];
	function Ao() {
		for (var e = 0; e < ko.length; e++) ko[e]._workInProgressVersionPrimary = null;
		ko.length = 0;
	}
	var jo = S.ReactCurrentDispatcher, Mo = S.ReactCurrentBatchConfig, No = 0, K = null, q = null, J = null, Po = !1, Fo = !1, Io = 0, Lo = 0;
	function Ro() {
		throw Error(r(321));
	}
	function zo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!R(e[n], t[n])) return !1;
		return !0;
	}
	function Bo(e, t, n, i, a, o) {
		if (No = o, K = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, jo.current = e === null || e.memoizedState === null ? Cs : ws, e = n(i, a), Fo) {
			o = 0;
			do {
				if (Fo = !1, Io = 0, 25 <= o) throw Error(r(301));
				o += 1, J = q = null, t.updateQueue = null, jo.current = Ts, e = n(i, a);
			} while (Fo);
		}
		if (jo.current = Ss, t = q !== null && q.next !== null, No = 0, J = q = K = null, Po = !1, t) throw Error(r(300));
		return e;
	}
	function Vo() {
		var e = Io !== 0;
		return Io = 0, e;
	}
	function Ho() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return J === null ? K.memoizedState = J = e : J = J.next = e, J;
	}
	function Uo() {
		if (q === null) {
			var e = K.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = q.next;
		var t = J === null ? K.memoizedState : J.next;
		if (t !== null) J = t, q = e;
		else {
			if (e === null) throw Error(r(310));
			q = e, e = {
				memoizedState: q.memoizedState,
				baseState: q.baseState,
				baseQueue: q.baseQueue,
				queue: q.queue,
				next: null
			}, J === null ? K.memoizedState = J = e : J = J.next = e;
		}
		return J;
	}
	function Wo(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function Go(e) {
		var t = Uo(), n = t.queue;
		if (n === null) throw Error(r(311));
		n.lastRenderedReducer = e;
		var i = q, a = i.baseQueue, o = n.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			i.baseQueue = a = o, n.pending = null;
		}
		if (a !== null) {
			o = a.next, i = i.baseState;
			var c = s = null, l = null, u = o;
			do {
				var d = u.lane;
				if ((No & d) === d) l !== null && (l = l.next = {
					lane: 0,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}), i = u.hasEagerState ? u.eagerState : e(i, u.action);
				else {
					var f = {
						lane: d,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					};
					l === null ? (c = l = f, s = i) : l = l.next = f, K.lanes |= d, Xc |= d;
				}
				u = u.next;
			} while (u !== null && u !== o);
			l === null ? s = i : l.next = c, R(i, t.memoizedState) || (Is = !0), t.memoizedState = i, t.baseState = s, t.baseQueue = l, n.lastRenderedState = i;
		}
		if (e = n.interleaved, e !== null) {
			a = e;
			do
				o = a.lane, K.lanes |= o, Xc |= o, a = a.next;
			while (a !== e);
		} else a === null && (n.lanes = 0);
		return [t.memoizedState, n.dispatch];
	}
	function Ko(e) {
		var t = Uo(), n = t.queue;
		if (n === null) throw Error(r(311));
		n.lastRenderedReducer = e;
		var i = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			R(o, t.memoizedState) || (Is = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, i];
	}
	function qo() {}
	function Jo(e, t) {
		var n = K, i = Uo(), a = t(), o = !R(i.memoizedState, a);
		if (o && (i.memoizedState = a, Is = !0), i = i.queue, os(Zo.bind(null, n, i, e), [e]), i.getSnapshot !== t || o || J !== null && J.memoizedState.tag & 1) {
			if (n.flags |= 2048, ts(9, Xo.bind(null, n, i, a, t), void 0, null), Gc === null) throw Error(r(349));
			No & 30 || Yo(n, t, a);
		}
		return a;
	}
	function Yo(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = K.updateQueue, t === null ? (t = {
			lastEffect: null,
			stores: null
		}, K.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function Xo(e, t, n, r) {
		t.value = n, t.getSnapshot = r, Qo(t) && $o(e);
	}
	function Zo(e, t, n) {
		return n(function() {
			Qo(t) && $o(e);
		});
	}
	function Qo(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !R(e, n);
		} catch {
			return !0;
		}
	}
	function $o(e) {
		var t = Ya(e, 1);
		t !== null && gl(t, e, 1, -1);
	}
	function es(e) {
		var t = Ho();
		return typeof e == "function" && (e = e()), t.memoizedState = t.baseState = e, e = {
			pending: null,
			interleaved: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Wo,
			lastRenderedState: e
		}, t.queue = e, e = e.dispatch = vs.bind(null, K, e), [t.memoizedState, e];
	}
	function ts(e, t, n, r) {
		return e = {
			tag: e,
			create: t,
			destroy: n,
			deps: r,
			next: null
		}, t = K.updateQueue, t === null ? (t = {
			lastEffect: null,
			stores: null
		}, K.updateQueue = t, t.lastEffect = e.next = e) : (n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e)), e;
	}
	function ns() {
		return Uo().memoizedState;
	}
	function rs(e, t, n, r) {
		var i = Ho();
		K.flags |= e, i.memoizedState = ts(1 | t, n, void 0, r === void 0 ? null : r);
	}
	function is(e, t, n, r) {
		var i = Uo();
		r = r === void 0 ? null : r;
		var a = void 0;
		if (q !== null) {
			var o = q.memoizedState;
			if (a = o.destroy, r !== null && zo(r, o.deps)) {
				i.memoizedState = ts(t, n, a, r);
				return;
			}
		}
		K.flags |= e, i.memoizedState = ts(1 | t, n, a, r);
	}
	function as(e, t) {
		return rs(8390656, 8, e, t);
	}
	function os(e, t) {
		return is(2048, 8, e, t);
	}
	function ss(e, t) {
		return is(4, 2, e, t);
	}
	function cs(e, t) {
		return is(4, 4, e, t);
	}
	function ls(e, t) {
		if (typeof t == "function") return e = e(), t(e), function() {
			t(null);
		};
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function us(e, t, n) {
		return n = n == null ? null : n.concat([e]), is(4, 4, ls.bind(null, t, e), n);
	}
	function ds() {}
	function fs(e, t) {
		var n = Uo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return r !== null && t !== null && zo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function ps(e, t) {
		var n = Uo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return r !== null && t !== null && zo(t, r[1]) ? r[0] : (e = e(), n.memoizedState = [e, t], e);
	}
	function ms(e, t, n) {
		return No & 21 ? (R(n, t) || (n = Kt(), K.lanes |= n, Xc |= n, e.baseState = !0), t) : (e.baseState && (e.baseState = !1, Is = !0), e.memoizedState = n);
	}
	function hs(e, t) {
		var n = j;
		j = n !== 0 && 4 > n ? n : 4, e(!0);
		var r = Mo.transition;
		Mo.transition = {};
		try {
			e(!1), t();
		} finally {
			j = n, Mo.transition = r;
		}
	}
	function gs() {
		return Uo().memoizedState;
	}
	function _s(e, t, n) {
		var r = hl(e);
		if (n = {
			lane: r,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, ys(e)) bs(t, n);
		else if (n = Ja(e, t, n, r), n !== null) {
			var i = ml();
			gl(n, e, r, i), xs(n, t, r);
		}
	}
	function vs(e, t, n) {
		var r = hl(e), i = {
			lane: r,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (ys(e)) bs(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, R(s, o)) {
					var c = t.interleaved;
					c === null ? (i.next = i, qa(t)) : (i.next = c.next, c.next = i), t.interleaved = i;
					return;
				}
			} catch {}
			n = Ja(e, t, i, r), n !== null && (i = ml(), gl(n, e, r, i), xs(n, t, r));
		}
	}
	function ys(e) {
		var t = e.alternate;
		return e === K || t !== null && t === K;
	}
	function bs(e, t) {
		Fo = Po = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function xs(e, t, n) {
		if (n & 4194240) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, Xt(e, n);
		}
	}
	var Ss = {
		readContext: Ga,
		useCallback: Ro,
		useContext: Ro,
		useEffect: Ro,
		useImperativeHandle: Ro,
		useInsertionEffect: Ro,
		useLayoutEffect: Ro,
		useMemo: Ro,
		useReducer: Ro,
		useRef: Ro,
		useState: Ro,
		useDebugValue: Ro,
		useDeferredValue: Ro,
		useTransition: Ro,
		useMutableSource: Ro,
		useSyncExternalStore: Ro,
		useId: Ro,
		unstable_isNewReconciler: !1
	}, Cs = {
		readContext: Ga,
		useCallback: function(e, t) {
			return Ho().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: Ga,
		useEffect: as,
		useImperativeHandle: function(e, t, n) {
			return n = n == null ? null : n.concat([e]), rs(4194308, 4, ls.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return rs(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			return rs(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = Ho();
			return t = t === void 0 ? null : t, e = e(), n.memoizedState = [e, t], e;
		},
		useReducer: function(e, t, n) {
			var r = Ho();
			return t = n === void 0 ? t : n(t), r.memoizedState = r.baseState = t, e = {
				pending: null,
				interleaved: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: t
			}, r.queue = e, e = e.dispatch = _s.bind(null, K, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = Ho();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: es,
		useDebugValue: ds,
		useDeferredValue: function(e) {
			return Ho().memoizedState = e;
		},
		useTransition: function() {
			var e = es(!1), t = e[0];
			return e = hs.bind(null, e[1]), Ho().memoizedState = e, [t, e];
		},
		useMutableSource: function() {},
		useSyncExternalStore: function(e, t, n) {
			var i = K, a = Ho();
			if (W) {
				if (n === void 0) throw Error(r(407));
				n = n();
			} else {
				if (n = t(), Gc === null) throw Error(r(349));
				No & 30 || Yo(i, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, as(Zo.bind(null, i, o, e), [e]), i.flags |= 2048, ts(9, Xo.bind(null, i, o, n, t), void 0, null), n;
		},
		useId: function() {
			var e = Ho(), t = Gc.identifierPrefix;
			if (W) {
				var n = va, r = _a;
				n = (r & ~(1 << 32 - A(r) - 1)).toString(32) + n, t = ":" + t + "R" + n, n = Io++, 0 < n && (t += "H" + n.toString(32)), t += ":";
			} else n = Lo++, t = ":" + t + "r" + n.toString(32) + ":";
			return e.memoizedState = t;
		},
		unstable_isNewReconciler: !1
	}, ws = {
		readContext: Ga,
		useCallback: fs,
		useContext: Ga,
		useEffect: os,
		useImperativeHandle: us,
		useInsertionEffect: ss,
		useLayoutEffect: cs,
		useMemo: ps,
		useReducer: Go,
		useRef: ns,
		useState: function() {
			return Go(Wo);
		},
		useDebugValue: ds,
		useDeferredValue: function(e) {
			return ms(Uo(), q.memoizedState, e);
		},
		useTransition: function() {
			return [Go(Wo)[0], Uo().memoizedState];
		},
		useMutableSource: qo,
		useSyncExternalStore: Jo,
		useId: gs,
		unstable_isNewReconciler: !1
	}, Ts = {
		readContext: Ga,
		useCallback: fs,
		useContext: Ga,
		useEffect: os,
		useImperativeHandle: us,
		useInsertionEffect: ss,
		useLayoutEffect: cs,
		useMemo: ps,
		useReducer: Ko,
		useRef: ns,
		useState: function() {
			return Ko(Wo);
		},
		useDebugValue: ds,
		useDeferredValue: function(e) {
			var t = Uo();
			return q === null ? t.memoizedState = e : ms(t, q.memoizedState, e);
		},
		useTransition: function() {
			return [Ko(Wo)[0], Uo().memoizedState];
		},
		useMutableSource: qo,
		useSyncExternalStore: Jo,
		useId: gs,
		unstable_isNewReconciler: !1
	};
	function Es(e, t) {
		try {
			var n = "", r = t;
			do
				n += ge(r), r = r.return;
			while (r);
			var i = n;
		} catch (e) {
			i = "\nError generating stack: " + e.message + "\n" + e.stack;
		}
		return {
			value: e,
			source: t,
			stack: i,
			digest: null
		};
	}
	function Ds(e, t, n) {
		return {
			value: e,
			source: null,
			stack: n ?? null,
			digest: t ?? null
		};
	}
	function Os(e, t) {
		try {
			console.error(t.value);
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	var ks = typeof WeakMap == "function" ? WeakMap : Map;
	function As(e, t, n) {
		n = $a(-1, n), n.tag = 3, n.payload = { element: null };
		var r = t.value;
		return n.callback = function() {
			il || (il = !0, al = r), Os(e, t);
		}, n;
	}
	function js(e, t, n) {
		n = $a(-1, n), n.tag = 3;
		var r = e.type.getDerivedStateFromError;
		if (typeof r == "function") {
			var i = t.value;
			n.payload = function() {
				return r(i);
			}, n.callback = function() {
				Os(e, t);
			};
		}
		var a = e.stateNode;
		return a !== null && typeof a.componentDidCatch == "function" && (n.callback = function() {
			Os(e, t), typeof r != "function" && (ol === null ? ol = /* @__PURE__ */ new Set([this]) : ol.add(this));
			var n = t.stack;
			this.componentDidCatch(t.value, { componentStack: n === null ? "" : n });
		}), n;
	}
	function Ms(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new ks();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (i.add(n), e = Bl.bind(null, e, t, n), t.then(e, e));
	}
	function Ns(e) {
		do {
			var t;
			if ((t = e.tag === 13) && (t = e.memoizedState, t = t === null || t.dehydrated !== null), t) return e;
			e = e.return;
		} while (e !== null);
		return null;
	}
	function Ps(e, t, n, r, i) {
		return e.mode & 1 ? (e.flags |= 65536, e.lanes = i, e) : (e === t ? e.flags |= 65536 : (e.flags |= 128, n.flags |= 131072, n.flags &= -52805, n.tag === 1 && (n.alternate === null ? n.tag = 17 : (t = $a(-1, 1), t.tag = 2, eo(n, t, 1))), n.lanes |= 1), e);
	}
	var Fs = S.ReactCurrentOwner, Is = !1;
	function Ls(e, t, n, r) {
		t.child = e === null ? vo(t, null, n, r) : _o(t, e.child, n, r);
	}
	function Rs(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		return Wa(t, i), r = Bo(e, t, n, r, a, i), n = Vo(), e !== null && !Is ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~i, ic(e, t, i)) : (W && n && xa(t), t.flags |= 1, Ls(e, t, r, i), t.child);
	}
	function zs(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !Jl(a) && a.defaultProps === void 0 && n.compare === null && n.defaultProps === void 0 ? (t.tag = 15, t.type = a, Bs(e, t, a, r, i)) : (e = Zl(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, (e.lanes & i) === 0) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Nr : n, n(o, r) && e.ref === t.ref) return ic(e, t, i);
		}
		return t.flags |= 1, e = Xl(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function Bs(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Nr(a, r) && e.ref === t.ref) {
				if (Is = !1, t.pendingProps = r = a, (e.lanes & i) !== 0) e.flags & 131072 && (Is = !0);
				else return t.lanes = e.lanes, ic(e, t, i);
			}
		}
		return Us(e, t, n, r, i);
	}
	function Vs(e, t, n) {
		var r = t.pendingProps, i = r.children, a = e === null ? null : e.memoizedState;
		if (r.mode === "hidden") {
			if (!(t.mode & 1)) t.memoizedState = {
				baseLanes: 0,
				cachePool: null,
				transitions: null
			}, U(Jc, qc), qc |= n;
			else {
				if (!(n & 1073741824)) return e = a === null ? n : a.baseLanes | n, t.lanes = t.childLanes = 1073741824, t.memoizedState = {
					baseLanes: e,
					cachePool: null,
					transitions: null
				}, t.updateQueue = null, U(Jc, qc), qc |= e, null;
				t.memoizedState = {
					baseLanes: 0,
					cachePool: null,
					transitions: null
				}, r = a === null ? n : a.baseLanes, U(Jc, qc), qc |= r;
			}
		} else a === null ? r = n : (r = a.baseLanes | n, t.memoizedState = null), U(Jc, qc), qc |= r;
		return Ls(e, t, i, n), t.child;
	}
	function Hs(e, t) {
		var n = t.ref;
		(e === null && n !== null || e !== null && e.ref !== n) && (t.flags |= 512, t.flags |= 2097152);
	}
	function Us(e, t, n, r, i) {
		var a = Qi(n) ? Xi : Ji.current;
		return a = Zi(t, a), Wa(t, i), n = Bo(e, t, n, r, a, i), r = Vo(), e !== null && !Is ? (t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~i, ic(e, t, i)) : (W && r && xa(t), t.flags |= 1, Ls(e, t, n, i), t.child);
	}
	function Ws(e, t, n, r, i) {
		if (Qi(n)) {
			var a = !0;
			na(t);
		} else a = !1;
		if (Wa(t, i), t.stateNode === null) rc(e, t), lo(t, n, r), fo(t, n, r, i), r = !0;
		else if (e === null) {
			var o = t.stateNode, s = t.memoizedProps;
			o.props = s;
			var c = o.context, l = n.contextType;
			typeof l == "object" && l ? l = Ga(l) : (l = Qi(n) ? Xi : Ji.current, l = Zi(t, l));
			var u = n.getDerivedStateFromProps, d = typeof u == "function" || typeof o.getSnapshotBeforeUpdate == "function";
			d || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (s !== r || c !== l) && uo(t, o, r, l), Xa = !1;
			var f = t.memoizedState;
			o.state = f, ro(t, r, o, i), c = t.memoizedState, s !== r || f !== c || Yi.current || Xa ? (typeof u == "function" && (oo(t, n, u, r), c = t.memoizedState), (s = Xa || co(t, n, s, r, f, c, l)) ? (d || typeof o.UNSAFE_componentWillMount != "function" && typeof o.componentWillMount != "function" || (typeof o.componentWillMount == "function" && o.componentWillMount(), typeof o.UNSAFE_componentWillMount == "function" && o.UNSAFE_componentWillMount()), typeof o.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = c), o.props = r, o.state = c, o.context = l, r = s) : (typeof o.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			o = t.stateNode, Qa(e, t), s = t.memoizedProps, l = t.type === t.elementType ? s : Ia(t.type, s), o.props = l, d = t.pendingProps, f = o.context, c = n.contextType, typeof c == "object" && c ? c = Ga(c) : (c = Qi(n) ? Xi : Ji.current, c = Zi(t, c));
			var p = n.getDerivedStateFromProps;
			(u = typeof p == "function" || typeof o.getSnapshotBeforeUpdate == "function") || typeof o.UNSAFE_componentWillReceiveProps != "function" && typeof o.componentWillReceiveProps != "function" || (s !== d || f !== c) && uo(t, o, r, c), Xa = !1, f = t.memoizedState, o.state = f, ro(t, r, o, i);
			var m = t.memoizedState;
			s !== d || f !== m || Yi.current || Xa ? (typeof p == "function" && (oo(t, n, p, r), m = t.memoizedState), (l = Xa || co(t, n, l, r, f, m, c) || !1) ? (u || typeof o.UNSAFE_componentWillUpdate != "function" && typeof o.componentWillUpdate != "function" || (typeof o.componentWillUpdate == "function" && o.componentWillUpdate(r, m, c), typeof o.UNSAFE_componentWillUpdate == "function" && o.UNSAFE_componentWillUpdate(r, m, c)), typeof o.componentDidUpdate == "function" && (t.flags |= 4), typeof o.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof o.componentDidUpdate != "function" || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = m), o.props = r, o.state = m, o.context = c, r = l) : (typeof o.componentDidUpdate != "function" || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof o.getSnapshotBeforeUpdate != "function" || s === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return Gs(e, t, n, r, a, i);
	}
	function Gs(e, t, n, r, i, a) {
		Hs(e, t);
		var o = !!(t.flags & 128);
		if (!r && !o) return i && ra(t, n, !1), ic(e, t, a);
		r = t.stateNode, Fs.current = t;
		var s = o && typeof n.getDerivedStateFromError != "function" ? null : r.render();
		return t.flags |= 1, e !== null && o ? (t.child = _o(t, e.child, null, a), t.child = _o(t, null, s, a)) : Ls(e, t, s, a), t.memoizedState = r.state, i && ra(t, n, !0), t.child;
	}
	function Ks(e) {
		var t = e.stateNode;
		t.pendingContext ? ea(e, t.pendingContext, t.pendingContext !== t.context) : t.context && ea(e, t.context, !1), wo(e, t.containerInfo);
	}
	function qs(e, t, n, r, i) {
		return Na(), Pa(i), t.flags |= 256, Ls(e, t, n, r), t.child;
	}
	var Js = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0
	};
	function Ys(e) {
		return {
			baseLanes: e,
			cachePool: null,
			transitions: null
		};
	}
	function Xs(e, t, n) {
		var r = t.pendingProps, i = G.current, a = !1, o = !!(t.flags & 128), s;
		if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : !!(i & 2)), s ? (a = !0, t.flags &= -129) : (e === null || e.memoizedState !== null) && (i |= 1), U(G, i & 1), e === null) return ka(t), e = t.memoizedState, e !== null && (e = e.dehydrated, e !== null) ? (t.lanes = t.mode & 1 ? e.data === "$!" ? 8 : 1073741824 : 1, null) : (o = r.children, e = r.fallback, a ? (r = t.mode, a = t.child, o = {
			mode: "hidden",
			children: o
		}, !(r & 1) && a !== null ? (a.childLanes = 0, a.pendingProps = o) : a = $l(o, r, 0, null), e = Ql(e, r, n, null), a.return = t, e.return = t, a.sibling = e, t.child = a, t.child.memoizedState = Ys(n), t.memoizedState = Js, e) : Zs(t, o));
		if (i = e.memoizedState, i !== null && (s = i.dehydrated, s !== null)) return $s(e, t, o, r, s, i, n);
		if (a) {
			a = r.fallback, o = t.mode, i = e.child, s = i.sibling;
			var c = {
				mode: "hidden",
				children: r.children
			};
			return !(o & 1) && t.child !== i ? (r = t.child, r.childLanes = 0, r.pendingProps = c, t.deletions = null) : (r = Xl(i, c), r.subtreeFlags = i.subtreeFlags & 14680064), s === null ? (a = Ql(a, o, n, null), a.flags |= 2) : a = Xl(s, a), a.return = t, r.return = t, r.sibling = a, t.child = r, r = a, a = t.child, o = e.child.memoizedState, o = o === null ? Ys(n) : {
				baseLanes: o.baseLanes | n,
				cachePool: null,
				transitions: o.transitions
			}, a.memoizedState = o, a.childLanes = e.childLanes & ~n, t.memoizedState = Js, r;
		}
		return a = e.child, e = a.sibling, r = Xl(a, {
			mode: "visible",
			children: r.children
		}), !(t.mode & 1) && (r.lanes = n), r.return = t, r.sibling = null, e !== null && (n = t.deletions, n === null ? (t.deletions = [e], t.flags |= 16) : n.push(e)), t.child = r, t.memoizedState = null, r;
	}
	function Zs(e, t) {
		return t = $l({
			mode: "visible",
			children: t
		}, e.mode, 0, null), t.return = e, e.child = t;
	}
	function Qs(e, t, n, r) {
		return r !== null && Pa(r), _o(t, e.child, null, n), e = Zs(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function $s(e, t, n, i, a, o, s) {
		if (n) return t.flags & 256 ? (t.flags &= -257, i = Ds(Error(r(422))), Qs(e, t, s, i)) : t.memoizedState === null ? (o = i.fallback, a = t.mode, i = $l({
			mode: "visible",
			children: i.children
		}, a, 0, null), o = Ql(o, a, s, null), o.flags |= 2, i.return = t, o.return = t, i.sibling = o, t.child = i, t.mode & 1 && _o(t, e.child, null, s), t.child.memoizedState = Ys(s), t.memoizedState = Js, o) : (t.child = e.child, t.flags |= 128, null);
		if (!(t.mode & 1)) return Qs(e, t, s, null);
		if (a.data === "$!") {
			if (i = a.nextSibling && a.nextSibling.dataset, i) var c = i.dgst;
			return i = c, o = Error(r(419)), i = Ds(o, i, void 0), Qs(e, t, s, i);
		}
		if (c = (s & e.childLanes) !== 0, Is || c) {
			if (i = Gc, i !== null) {
				switch (s & -s) {
					case 4:
						a = 2;
						break;
					case 16:
						a = 8;
						break;
					case 64:
					case 128:
					case 256:
					case 512:
					case 1024:
					case 2048:
					case 4096:
					case 8192:
					case 16384:
					case 32768:
					case 65536:
					case 131072:
					case 262144:
					case 524288:
					case 1048576:
					case 2097152:
					case 4194304:
					case 8388608:
					case 16777216:
					case 33554432:
					case 67108864:
						a = 32;
						break;
					case 536870912:
						a = 268435456;
						break;
					default: a = 0;
				}
				a = (a & (i.suspendedLanes | s)) === 0 ? a : 0, a !== 0 && a !== o.retryLane && (o.retryLane = a, Ya(e, a), gl(i, e, a, -1));
			}
			return Al(), i = Ds(Error(r(421))), Qs(e, t, s, i);
		}
		return a.data === "$?" ? (t.flags |= 128, t.child = e.child, t = Hl.bind(null, e), a._reactRetry = t, null) : (e = o.treeContext, wa = ji(a.nextSibling), Ca = t, W = !0, Ta = null, e !== null && (ma[ha++] = _a, ma[ha++] = va, ma[ha++] = ga, _a = e.id, va = e.overflow, ga = t), t = Zs(t, i.children), t.flags |= 4096, t);
	}
	function ec(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), Ua(e.return, t, n);
	}
	function tc(e, t, n, r, i) {
		var a = e.memoizedState;
		a === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i
		} : (a.isBackwards = t, a.rendering = null, a.renderingStartTime = 0, a.last = r, a.tail = n, a.tailMode = i);
	}
	function nc(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		if (Ls(e, t, r.children, n), r = G.current, r & 2) r = r & 1 | 2, t.flags |= 128;
		else {
			if (e !== null && e.flags & 128) a: for (e = t.child; e !== null;) {
				if (e.tag === 13) e.memoizedState !== null && ec(e, n, t);
				else if (e.tag === 19) ec(e, n, t);
				else if (e.child !== null) {
					e.child.return = e, e = e.child;
					continue;
				}
				if (e === t) break a;
				for (; e.sibling === null;) {
					if (e.return === null || e.return === t) break a;
					e = e.return;
				}
				e.sibling.return = e.return, e = e.sibling;
			}
			r &= 1;
		}
		if (U(G, r), !(t.mode & 1)) t.memoizedState = null;
		else switch (i) {
			case "forwards":
				for (n = t.child, i = null; n !== null;) e = n.alternate, e !== null && Oo(e) === null && (i = n), n = n.sibling;
				n = i, n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), tc(t, !1, i, n, a);
				break;
			case "backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && Oo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				tc(t, !0, n, null, a);
				break;
			case "together":
				tc(t, !1, null, null, void 0);
				break;
			default: t.memoizedState = null;
		}
		return t.child;
	}
	function rc(e, t) {
		!(t.mode & 1) && e !== null && (e.alternate = null, t.alternate = null, t.flags |= 2);
	}
	function ic(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), Xc |= t.lanes, (n & t.childLanes) === 0) return null;
		if (e !== null && t.child !== e.child) throw Error(r(153));
		if (t.child !== null) {
			for (e = t.child, n = Xl(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = Xl(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function ac(e, t, n) {
		switch (t.tag) {
			case 3:
				Ks(t), Na();
				break;
			case 5:
				Eo(t);
				break;
			case 1:
				Qi(t.type) && na(t);
				break;
			case 4:
				wo(t, t.stateNode.containerInfo);
				break;
			case 10:
				var r = t.type._context, i = t.memoizedProps.value;
				U(La, r._currentValue), r._currentValue = i;
				break;
			case 13:
				if (r = t.memoizedState, r !== null) return r.dehydrated === null ? (n & t.child.childLanes) === 0 ? (U(G, G.current & 1), e = ic(e, t, n), e === null ? null : e.sibling) : Xs(e, t, n) : (U(G, G.current & 1), t.flags |= 128, null);
				U(G, G.current & 1);
				break;
			case 19:
				if (r = (n & t.childLanes) !== 0, e.flags & 128) {
					if (r) return nc(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), U(G, G.current), r) break;
				return null;
			case 22:
			case 23: return t.lanes = 0, Vs(e, t, n);
		}
		return ic(e, t, n);
	}
	var oc = function(e, t) {
		for (var n = t.child; n !== null;) {
			if (n.tag === 5 || n.tag === 6) e.appendChild(n.stateNode);
			else if (n.tag !== 4 && n.child !== null) {
				n.child.return = n, n = n.child;
				continue;
			}
			if (n === t) break;
			for (; n.sibling === null;) {
				if (n.return === null || n.return === t) return;
				n = n.return;
			}
			n.sibling.return = n.return, n = n.sibling;
		}
	}, sc = function(e, t, n, r) {
		var i = e.memoizedProps;
		if (i !== r) {
			e = t.stateNode, Co(bo.current);
			var o = null;
			switch (n) {
				case "input":
					i = Te(e, i), r = Te(e, r), o = [];
					break;
				case "select":
					i = D({}, i, { value: void 0 }), r = D({}, r, { value: void 0 }), o = [];
					break;
				case "textarea":
					i = Ne(e, i), r = Ne(e, r), o = [];
					break;
				default: typeof i.onClick != "function" && typeof r.onClick == "function" && (e.onclick = xi);
			}
			qe(n, r);
			var s;
			for (u in n = null, i) if (!r.hasOwnProperty(u) && i.hasOwnProperty(u) && i[u] != null) {
				if (u === "style") {
					var c = i[u];
					for (s in c) c.hasOwnProperty(s) && (n ||= {}, n[s] = "");
				} else u !== "dangerouslySetInnerHTML" && u !== "children" && u !== "suppressContentEditableWarning" && u !== "suppressHydrationWarning" && u !== "autoFocus" && (a.hasOwnProperty(u) ? o ||= [] : (o ||= []).push(u, null));
			}
			for (u in r) {
				var l = r[u];
				if (c = i?.[u], r.hasOwnProperty(u) && l !== c && (l != null || c != null)) {
					if (u === "style") {
						if (c) {
							for (s in c) !c.hasOwnProperty(s) || l && l.hasOwnProperty(s) || (n ||= {}, n[s] = "");
							for (s in l) l.hasOwnProperty(s) && c[s] !== l[s] && (n ||= {}, n[s] = l[s]);
						} else n || (o ||= [], o.push(u, n)), n = l;
					} else u === "dangerouslySetInnerHTML" ? (l = l ? l.__html : void 0, c = c ? c.__html : void 0, l != null && c !== l && (o ||= []).push(u, l)) : u === "children" ? typeof l != "string" && typeof l != "number" || (o ||= []).push(u, "" + l) : u !== "suppressContentEditableWarning" && u !== "suppressHydrationWarning" && (a.hasOwnProperty(u) ? (l != null && u === "onScroll" && V("scroll", e), o || c === l || (o = [])) : (o ||= []).push(u, l));
				}
			}
			n && (o ||= []).push("style", n);
			var u = o;
			(t.updateQueue = u) && (t.flags |= 4);
		}
	}, cc = function(e, t, n, r) {
		n !== r && (t.flags |= 4);
	};
	function lc(e, t) {
		if (!W) switch (e.tailMode) {
			case "hidden":
				t = e.tail;
				for (var n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
				break;
			case "collapsed":
				n = e.tail;
				for (var r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
		}
	}
	function uc(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 14680064, r |= i.flags & 14680064, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function dc(e, t, n) {
		var i = t.pendingProps;
		switch (Sa(t), t.tag) {
			case 2:
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return uc(t), null;
			case 1: return Qi(t.type) && $i(), uc(t), null;
			case 3: return i = t.stateNode, To(), H(Yi), H(Ji), Ao(), i.pendingContext && (i.context = i.pendingContext, i.pendingContext = null), (e === null || e.child === null) && (ja(t) ? t.flags |= 4 : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Ta !== null && (bl(Ta), Ta = null))), uc(t), null;
			case 5:
				Do(t);
				var o = Co(So.current);
				if (n = t.type, e !== null && t.stateNode != null) sc(e, t, n, i, o), e.ref !== t.ref && (t.flags |= 512, t.flags |= 2097152);
				else {
					if (!i) {
						if (t.stateNode === null) throw Error(r(166));
						return uc(t), null;
					}
					if (e = Co(bo.current), ja(t)) {
						i = t.stateNode, n = t.type;
						var s = t.memoizedProps;
						switch (i[Pi] = t, i[Fi] = s, e = !!(t.mode & 1), n) {
							case "dialog":
								V("cancel", i), V("close", i);
								break;
							case "iframe":
							case "object":
							case "embed":
								V("load", i);
								break;
							case "video":
							case "audio":
								for (o = 0; o < ii.length; o++) V(ii[o], i);
								break;
							case "source":
								V("error", i);
								break;
							case "img":
							case "image":
							case "link":
								V("error", i), V("load", i);
								break;
							case "details":
								V("toggle", i);
								break;
							case "input":
								Ee(i, s), V("invalid", i);
								break;
							case "select":
								i._wrapperState = { wasMultiple: !!s.multiple }, V("invalid", i);
								break;
							case "textarea": Pe(i, s), V("invalid", i);
						}
						for (var c in qe(n, s), o = null, s) if (s.hasOwnProperty(c)) {
							var l = s[c];
							c === "children" ? typeof l == "string" ? i.textContent !== l && (!0 !== s.suppressHydrationWarning && bi(i.textContent, l, e), o = ["children", l]) : typeof l == "number" && i.textContent !== "" + l && (!0 !== s.suppressHydrationWarning && bi(i.textContent, l, e), o = ["children", "" + l]) : a.hasOwnProperty(c) && l != null && c === "onScroll" && V("scroll", i);
						}
						switch (n) {
							case "input":
								Se(i), ke(i, s, !0);
								break;
							case "textarea":
								Se(i), Ie(i);
								break;
							case "select":
							case "option": break;
							default: typeof s.onClick == "function" && (i.onclick = xi);
						}
						i = o, t.updateQueue = i, i !== null && (t.flags |= 4);
					} else {
						c = o.nodeType === 9 ? o : o.ownerDocument, e === "http://www.w3.org/1999/xhtml" && (e = Le(n)), e === "http://www.w3.org/1999/xhtml" ? n === "script" ? (e = c.createElement("div"), e.innerHTML = "<script><\/script>", e = e.removeChild(e.firstChild)) : typeof i.is == "string" ? e = c.createElement(n, { is: i.is }) : (e = c.createElement(n), n === "select" && (c = e, i.multiple ? c.multiple = !0 : i.size && (c.size = i.size))) : e = c.createElementNS(e, n), e[Pi] = t, e[Fi] = i, oc(e, t, !1, !1), t.stateNode = e;
						a: {
							switch (c = Je(n, i), n) {
								case "dialog":
									V("cancel", e), V("close", e), o = i;
									break;
								case "iframe":
								case "object":
								case "embed":
									V("load", e), o = i;
									break;
								case "video":
								case "audio":
									for (o = 0; o < ii.length; o++) V(ii[o], e);
									o = i;
									break;
								case "source":
									V("error", e), o = i;
									break;
								case "img":
								case "image":
								case "link":
									V("error", e), V("load", e), o = i;
									break;
								case "details":
									V("toggle", e), o = i;
									break;
								case "input":
									Ee(e, i), o = Te(e, i), V("invalid", e);
									break;
								case "option":
									o = i;
									break;
								case "select":
									e._wrapperState = { wasMultiple: !!i.multiple }, o = D({}, i, { value: void 0 }), V("invalid", e);
									break;
								case "textarea":
									Pe(e, i), o = Ne(e, i), V("invalid", e);
									break;
								default: o = i;
							}
							for (s in qe(n, o), l = o, l) if (l.hasOwnProperty(s)) {
								var u = l[s];
								s === "style" ? Ge(e, u) : s === "dangerouslySetInnerHTML" ? (u = u ? u.__html : void 0, u != null && Be(e, u)) : s === "children" ? typeof u == "string" ? (n !== "textarea" || u !== "") && Ve(e, u) : typeof u == "number" && Ve(e, "" + u) : s !== "suppressContentEditableWarning" && s !== "suppressHydrationWarning" && s !== "autoFocus" && (a.hasOwnProperty(s) ? u != null && s === "onScroll" && V("scroll", e) : u != null && x(e, s, u, c));
							}
							switch (n) {
								case "input":
									Se(e), ke(e, i, !1);
									break;
								case "textarea":
									Se(e), Ie(e);
									break;
								case "option":
									i.value != null && e.setAttribute("value", "" + ye(i.value));
									break;
								case "select":
									e.multiple = !!i.multiple, s = i.value, s == null ? i.defaultValue != null && Me(e, !!i.multiple, i.defaultValue, !0) : Me(e, !!i.multiple, s, !1);
									break;
								default: typeof o.onClick == "function" && (e.onclick = xi);
							}
							switch (n) {
								case "button":
								case "input":
								case "select":
								case "textarea":
									i = !!i.autoFocus;
									break a;
								case "img":
									i = !0;
									break a;
								default: i = !1;
							}
						}
						i && (t.flags |= 4);
					}
					t.ref !== null && (t.flags |= 512, t.flags |= 2097152);
				}
				return uc(t), null;
			case 6:
				if (e && t.stateNode != null) cc(e, t, e.memoizedProps, i);
				else {
					if (typeof i != "string" && t.stateNode === null) throw Error(r(166));
					if (n = Co(So.current), Co(bo.current), ja(t)) {
						if (i = t.stateNode, n = t.memoizedProps, i[Pi] = t, (s = i.nodeValue !== n) && (e = Ca, e !== null)) switch (e.tag) {
							case 3:
								bi(i.nodeValue, n, !!(e.mode & 1));
								break;
							case 5: !0 !== e.memoizedProps.suppressHydrationWarning && bi(i.nodeValue, n, !!(e.mode & 1));
						}
						s && (t.flags |= 4);
					} else i = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(i), i[Pi] = t, t.stateNode = i;
				}
				return uc(t), null;
			case 13:
				if (H(G), i = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (W && wa !== null && t.mode & 1 && !(t.flags & 128)) Ma(), Na(), t.flags |= 98560, s = !1;
					else if (s = ja(t), i !== null && i.dehydrated !== null) {
						if (e === null) {
							if (!s) throw Error(r(318));
							if (s = t.memoizedState, s = s === null ? null : s.dehydrated, !s) throw Error(r(317));
							s[Pi] = t;
						} else Na(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						uc(t), s = !1;
					} else Ta !== null && (bl(Ta), Ta = null), s = !0;
					if (!s) return t.flags & 65536 ? t : null;
				}
				return t.flags & 128 ? (t.lanes = n, t) : (i = i !== null, i !== (e !== null && e.memoizedState !== null) && i && (t.child.flags |= 8192, t.mode & 1 && (e === null || G.current & 1 ? Q === 0 && (Q = 3) : Al())), t.updateQueue !== null && (t.flags |= 4), uc(t), null);
			case 4: return To(), e === null && ui(t.stateNode.containerInfo), uc(t), null;
			case 10: return Ha(t.type._context), uc(t), null;
			case 17: return Qi(t.type) && $i(), uc(t), null;
			case 19:
				if (H(G), s = t.memoizedState, s === null) return uc(t), null;
				if (i = !!(t.flags & 128), c = s.rendering, c === null) {
					if (i) lc(s, !1);
					else {
						if (Q !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (c = Oo(e), c !== null) {
								for (t.flags |= 128, lc(s, !1), i = c.updateQueue, i !== null && (t.updateQueue = i, t.flags |= 4), t.subtreeFlags = 0, i = n, n = t.child; n !== null;) s = n, e = i, s.flags &= 14680066, c = s.alternate, c === null ? (s.childLanes = 0, s.lanes = e, s.child = null, s.subtreeFlags = 0, s.memoizedProps = null, s.memoizedState = null, s.updateQueue = null, s.dependencies = null, s.stateNode = null) : (s.childLanes = c.childLanes, s.lanes = c.lanes, s.child = c.child, s.subtreeFlags = 0, s.deletions = null, s.memoizedProps = c.memoizedProps, s.memoizedState = c.memoizedState, s.updateQueue = c.updateQueue, s.type = c.type, e = c.dependencies, s.dependencies = e === null ? null : {
									lanes: e.lanes,
									firstContext: e.firstContext
								}), n = n.sibling;
								return U(G, G.current & 1 | 2), t.child;
							}
							e = e.sibling;
						}
						s.tail !== null && O() > nl && (t.flags |= 128, i = !0, lc(s, !1), t.lanes = 4194304);
					}
				} else {
					if (!i) {
						if (e = Oo(c), e !== null) {
							if (t.flags |= 128, i = !0, n = e.updateQueue, n !== null && (t.updateQueue = n, t.flags |= 4), lc(s, !0), s.tail === null && s.tailMode === "hidden" && !c.alternate && !W) return uc(t), null;
						} else 2 * O() - s.renderingStartTime > nl && n !== 1073741824 && (t.flags |= 128, i = !0, lc(s, !1), t.lanes = 4194304);
					}
					s.isBackwards ? (c.sibling = t.child, t.child = c) : (n = s.last, n === null ? t.child = c : n.sibling = c, s.last = c);
				}
				return s.tail === null ? (uc(t), null) : (t = s.tail, s.rendering = t, s.tail = t.sibling, s.renderingStartTime = O(), t.sibling = null, n = G.current, U(G, i ? n & 1 | 2 : n & 1), t);
			case 22:
			case 23: return El(), i = t.memoizedState !== null, e !== null && e.memoizedState !== null !== i && (t.flags |= 8192), i && t.mode & 1 ? qc & 1073741824 && (uc(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : uc(t), null;
			case 24: return null;
			case 25: return null;
		}
		throw Error(r(156, t.tag));
	}
	function fc(e, t) {
		switch (Sa(t), t.tag) {
			case 1: return Qi(t.type) && $i(), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return To(), H(Yi), H(Ji), Ao(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 5: return Do(t), null;
			case 13:
				if (H(G), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(r(340));
					Na();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return H(G), null;
			case 4: return To(), null;
			case 10: return Ha(t.type._context), null;
			case 22:
			case 23: return El(), null;
			case 24: return null;
			default: return null;
		}
	}
	var pc = !1, mc = !1, hc = typeof WeakSet == "function" ? WeakSet : Set, Y = null;
	function gc(e, t) {
		var n = e.ref;
		if (n !== null) {
			if (typeof n == "function") try {
				n(null);
			} catch (n) {
				$(e, t, n);
			}
			else n.current = null;
		}
	}
	function _c(e, t, n) {
		try {
			n();
		} catch (n) {
			$(e, t, n);
		}
	}
	var vc = !1;
	function yc(e, t) {
		if (Si = xn, e = Lr(), Rr(e)) {
			if ("selectionStart" in e) var n = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else a: {
				n = (n = e.ownerDocument) && n.defaultView || window;
				var i = n.getSelection && n.getSelection();
				if (i && i.rangeCount !== 0) {
					n = i.anchorNode;
					var a = i.anchorOffset, o = i.focusNode;
					i = i.focusOffset;
					try {
						n.nodeType, o.nodeType;
					} catch {
						n = null;
						break a;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					b: for (;;) {
						for (var m; f !== n || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || i !== 0 && f.nodeType !== 3 || (l = s + i), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break b;
							if (p === n && ++u === a && (c = s), p === o && ++d === i && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					n = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else n = null;
			}
			n ||= {
				start: 0,
				end: 0
			};
		} else n = null;
		for (Ci = {
			focusedElem: e,
			selectionRange: n
		}, xn = !1, Y = t; Y !== null;) if (t = Y, e = t.child, t.subtreeFlags & 1028 && e !== null) e.return = t, Y = e;
		else for (; Y !== null;) {
			t = Y;
			try {
				var h = t.alternate;
				if (t.flags & 1024) switch (t.tag) {
					case 0:
					case 11:
					case 15: break;
					case 1:
						if (h !== null) {
							var g = h.memoizedProps, _ = h.memoizedState, v = t.stateNode;
							v.__reactInternalSnapshotBeforeUpdate = v.getSnapshotBeforeUpdate(t.elementType === t.type ? g : Ia(t.type, g), _);
						}
						break;
					case 3:
						var y = t.stateNode.containerInfo;
						y.nodeType === 1 ? y.textContent = "" : y.nodeType === 9 && y.documentElement && y.removeChild(y.documentElement);
						break;
					case 5:
					case 6:
					case 4:
					case 17: break;
					default: throw Error(r(163));
				}
			} catch (e) {
				$(t, t.return, e);
			}
			if (e = t.sibling, e !== null) {
				e.return = t.return, Y = e;
				break;
			}
			Y = t.return;
		}
		return h = vc, vc = !1, h;
	}
	function bc(e, t, n) {
		var r = t.updateQueue;
		if (r = r === null ? null : r.lastEffect, r !== null) {
			var i = r = r.next;
			do {
				if ((i.tag & e) === e) {
					var a = i.destroy;
					i.destroy = void 0, a !== void 0 && _c(t, n, a);
				}
				i = i.next;
			} while (i !== r);
		}
	}
	function xc(e, t) {
		if (t = t.updateQueue, t = t === null ? null : t.lastEffect, t !== null) {
			var n = t = t.next;
			do {
				if ((n.tag & e) === e) {
					var r = n.create;
					n.destroy = r();
				}
				n = n.next;
			} while (n !== t);
		}
	}
	function Sc(e) {
		var t = e.ref;
		if (t !== null) {
			var n = e.stateNode;
			switch (e.tag) {
				case 5:
					e = n;
					break;
				default: e = n;
			}
			typeof t == "function" ? t(e) : t.current = e;
		}
	}
	function Cc(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, Cc(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && (delete t[Pi], delete t[Fi], delete t[Li], delete t[Ri], delete t[zi])), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	function wc(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 4;
	}
	function Tc(e) {
		a: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || wc(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.flags & 2 || e.child === null || e.tag === 4) continue a;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Ec(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? n.nodeType === 8 ? n.parentNode.insertBefore(e, t) : n.insertBefore(e, t) : (n.nodeType === 8 ? (t = n.parentNode, t.insertBefore(e, n)) : (t = n, t.appendChild(e)), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = xi));
		else if (r !== 4 && (e = e.child, e !== null)) for (Ec(e, t, n), e = e.sibling; e !== null;) Ec(e, t, n), e = e.sibling;
	}
	function Dc(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
		else if (r !== 4 && (e = e.child, e !== null)) for (Dc(e, t, n), e = e.sibling; e !== null;) Dc(e, t, n), e = e.sibling;
	}
	var Oc = null, kc = !1;
	function Ac(e, t, n) {
		for (n = n.child; n !== null;) jc(e, t, n), n = n.sibling;
	}
	function jc(e, t, n) {
		if (Pt && typeof Pt.onCommitFiberUnmount == "function") try {
			Pt.onCommitFiberUnmount(Nt, n);
		} catch {}
		switch (n.tag) {
			case 5: mc || gc(n, t);
			case 6:
				var r = Oc, i = kc;
				Oc = null, Ac(e, t, n), Oc = r, kc = i, Oc !== null && (kc ? (e = Oc, n = n.stateNode, e.nodeType === 8 ? e.parentNode.removeChild(n) : e.removeChild(n)) : Oc.removeChild(n.stateNode));
				break;
			case 18:
				Oc !== null && (kc ? (e = Oc, n = n.stateNode, e.nodeType === 8 ? Ai(e.parentNode, n) : e.nodeType === 1 && Ai(e, n), yn(e)) : Ai(Oc, n.stateNode));
				break;
			case 4:
				r = Oc, i = kc, Oc = n.stateNode.containerInfo, kc = !0, Ac(e, t, n), Oc = r, kc = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				if (!mc && (r = n.updateQueue, r !== null && (r = r.lastEffect, r !== null))) {
					i = r = r.next;
					do {
						var a = i, o = a.destroy;
						a = a.tag, o !== void 0 && (a & 2 || a & 4) && _c(n, t, o), i = i.next;
					} while (i !== r);
				}
				Ac(e, t, n);
				break;
			case 1:
				if (!mc && (gc(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function")) try {
					r.props = n.memoizedProps, r.state = n.memoizedState, r.componentWillUnmount();
				} catch (e) {
					$(n, t, e);
				}
				Ac(e, t, n);
				break;
			case 21:
				Ac(e, t, n);
				break;
			case 22:
				n.mode & 1 ? (mc = (r = mc) || n.memoizedState !== null, Ac(e, t, n), mc = r) : Ac(e, t, n);
				break;
			default: Ac(e, t, n);
		}
	}
	function Mc(e) {
		var t = e.updateQueue;
		if (t !== null) {
			e.updateQueue = null;
			var n = e.stateNode;
			n === null && (n = e.stateNode = new hc()), t.forEach(function(t) {
				var r = Ul.bind(null, e, t);
				n.has(t) || (n.add(t), t.then(r, r));
			});
		}
	}
	function Nc(e, t) {
		var n = t.deletions;
		if (n !== null) for (var i = 0; i < n.length; i++) {
			var a = n[i];
			try {
				var o = e, s = t, c = s;
				a: for (; c !== null;) {
					switch (c.tag) {
						case 5:
							Oc = c.stateNode, kc = !1;
							break a;
						case 3:
							Oc = c.stateNode.containerInfo, kc = !0;
							break a;
						case 4:
							Oc = c.stateNode.containerInfo, kc = !0;
							break a;
					}
					c = c.return;
				}
				if (Oc === null) throw Error(r(160));
				jc(o, s, a), Oc = null, kc = !1;
				var l = a.alternate;
				l !== null && (l.return = null), a.return = null;
			} catch (e) {
				$(a, t, e);
			}
		}
		if (t.subtreeFlags & 12854) for (t = t.child; t !== null;) Pc(t, e), t = t.sibling;
	}
	function Pc(e, t) {
		var n = e.alternate, i = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (Nc(t, e), Fc(e), i & 4) {
					try {
						bc(3, e, e.return), xc(3, e);
					} catch (t) {
						$(e, e.return, t);
					}
					try {
						bc(5, e, e.return);
					} catch (t) {
						$(e, e.return, t);
					}
				}
				break;
			case 1:
				Nc(t, e), Fc(e), i & 512 && n !== null && gc(n, n.return);
				break;
			case 5:
				if (Nc(t, e), Fc(e), i & 512 && n !== null && gc(n, n.return), e.flags & 32) {
					var a = e.stateNode;
					try {
						Ve(a, "");
					} catch (t) {
						$(e, e.return, t);
					}
				}
				if (i & 4 && (a = e.stateNode, a != null)) {
					var o = e.memoizedProps, s = n === null ? o : n.memoizedProps, c = e.type, l = e.updateQueue;
					if (e.updateQueue = null, l !== null) try {
						c === "input" && o.type === "radio" && o.name != null && De(a, o), Je(c, s);
						var u = Je(c, o);
						for (s = 0; s < l.length; s += 2) {
							var d = l[s], f = l[s + 1];
							d === "style" ? Ge(a, f) : d === "dangerouslySetInnerHTML" ? Be(a, f) : d === "children" ? Ve(a, f) : x(a, d, f, u);
						}
						switch (c) {
							case "input":
								Oe(a, o);
								break;
							case "textarea":
								Fe(a, o);
								break;
							case "select":
								var p = a._wrapperState.wasMultiple;
								a._wrapperState.wasMultiple = !!o.multiple;
								var m = o.value;
								m == null ? p !== !!o.multiple && (o.defaultValue == null ? Me(a, !!o.multiple, o.multiple ? [] : "", !1) : Me(a, !!o.multiple, o.defaultValue, !0)) : Me(a, !!o.multiple, m, !1);
						}
						a[Fi] = o;
					} catch (t) {
						$(e, e.return, t);
					}
				}
				break;
			case 6:
				if (Nc(t, e), Fc(e), i & 4) {
					if (e.stateNode === null) throw Error(r(162));
					a = e.stateNode, o = e.memoizedProps;
					try {
						a.nodeValue = o;
					} catch (t) {
						$(e, e.return, t);
					}
				}
				break;
			case 3:
				if (Nc(t, e), Fc(e), i & 4 && n !== null && n.memoizedState.isDehydrated) try {
					yn(t.containerInfo);
				} catch (t) {
					$(e, e.return, t);
				}
				break;
			case 4:
				Nc(t, e), Fc(e);
				break;
			case 13:
				Nc(t, e), Fc(e), a = e.child, a.flags & 8192 && (o = a.memoizedState !== null, a.stateNode.isHidden = o, !o || a.alternate !== null && a.alternate.memoizedState !== null || (tl = O())), i & 4 && Mc(e);
				break;
			case 22:
				if (d = n !== null && n.memoizedState !== null, e.mode & 1 ? (mc = (u = mc) || d, Nc(t, e), mc = u) : Nc(t, e), Fc(e), i & 8192) {
					if (u = e.memoizedState !== null, (e.stateNode.isHidden = u) && !d && e.mode & 1) for (Y = e, d = e.child; d !== null;) {
						for (f = Y = d; Y !== null;) {
							switch (p = Y, m = p.child, p.tag) {
								case 0:
								case 11:
								case 14:
								case 15:
									bc(4, p, p.return);
									break;
								case 1:
									gc(p, p.return);
									var h = p.stateNode;
									if (typeof h.componentWillUnmount == "function") {
										i = p, n = p.return;
										try {
											t = i, h.props = t.memoizedProps, h.state = t.memoizedState, h.componentWillUnmount();
										} catch (e) {
											$(i, n, e);
										}
									}
									break;
								case 5:
									gc(p, p.return);
									break;
								case 22: if (p.memoizedState !== null) {
									zc(f);
									continue;
								}
							}
							m === null ? zc(f) : (m.return = p, Y = m);
						}
						d = d.sibling;
					}
					a: for (d = null, f = e;;) {
						if (f.tag === 5) {
							if (d === null) {
								d = f;
								try {
									a = f.stateNode, u ? (o = a.style, typeof o.setProperty == "function" ? o.setProperty("display", "none", "important") : o.display = "none") : (c = f.stateNode, l = f.memoizedProps.style, s = l != null && l.hasOwnProperty("display") ? l.display : null, c.style.display = We("display", s));
								} catch (t) {
									$(e, e.return, t);
								}
							}
						} else if (f.tag === 6) {
							if (d === null) try {
								f.stateNode.nodeValue = u ? "" : f.memoizedProps;
							} catch (t) {
								$(e, e.return, t);
							}
						} else if ((f.tag !== 22 && f.tag !== 23 || f.memoizedState === null || f === e) && f.child !== null) {
							f.child.return = f, f = f.child;
							continue;
						}
						if (f === e) break a;
						for (; f.sibling === null;) {
							if (f.return === null || f.return === e) break a;
							d === f && (d = null), f = f.return;
						}
						d === f && (d = null), f.sibling.return = f.return, f = f.sibling;
					}
				}
				break;
			case 19:
				Nc(t, e), Fc(e), i & 4 && Mc(e);
				break;
			case 21: break;
			default: Nc(t, e), Fc(e);
		}
	}
	function Fc(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				a: {
					for (var n = e.return; n !== null;) {
						if (wc(n)) {
							var i = n;
							break a;
						}
						n = n.return;
					}
					throw Error(r(160));
				}
				switch (i.tag) {
					case 5:
						var a = i.stateNode;
						i.flags & 32 && (Ve(a, ""), i.flags &= -33), Dc(e, Tc(e), a);
						break;
					case 3:
					case 4:
						var o = i.stateNode.containerInfo;
						Ec(e, Tc(e), o);
						break;
					default: throw Error(r(161));
				}
			} catch (t) {
				$(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function Ic(e, t, n) {
		Y = e, Lc(e, t, n);
	}
	function Lc(e, t, n) {
		for (var r = !!(e.mode & 1); Y !== null;) {
			var i = Y, a = i.child;
			if (i.tag === 22 && r) {
				var o = i.memoizedState !== null || pc;
				if (!o) {
					var s = i.alternate, c = s !== null && s.memoizedState !== null || mc;
					s = pc;
					var l = mc;
					if (pc = o, (mc = c) && !l) for (Y = i; Y !== null;) o = Y, c = o.child, o.tag === 22 && o.memoizedState !== null || c === null ? Bc(i) : (c.return = o, Y = c);
					for (; a !== null;) Y = a, Lc(a, t, n), a = a.sibling;
					Y = i, pc = s, mc = l;
				}
				Rc(e, t, n);
			} else i.subtreeFlags & 8772 && a !== null ? (a.return = i, Y = a) : Rc(e, t, n);
		}
	}
	function Rc(e) {
		for (; Y !== null;) {
			var t = Y;
			if (t.flags & 8772) {
				var n = t.alternate;
				try {
					if (t.flags & 8772) switch (t.tag) {
						case 0:
						case 11:
						case 15:
							mc || xc(5, t);
							break;
						case 1:
							var i = t.stateNode;
							if (t.flags & 4 && !mc) {
								if (n === null) i.componentDidMount();
								else {
									var a = t.elementType === t.type ? n.memoizedProps : Ia(t.type, n.memoizedProps);
									i.componentDidUpdate(a, n.memoizedState, i.__reactInternalSnapshotBeforeUpdate);
								}
							}
							var o = t.updateQueue;
							o !== null && io(t, o, i);
							break;
						case 3:
							var s = t.updateQueue;
							if (s !== null) {
								if (n = null, t.child !== null) switch (t.child.tag) {
									case 5:
										n = t.child.stateNode;
										break;
									case 1: n = t.child.stateNode;
								}
								io(t, s, n);
							}
							break;
						case 5:
							var c = t.stateNode;
							if (n === null && t.flags & 4) {
								n = c;
								var l = t.memoizedProps;
								switch (t.type) {
									case "button":
									case "input":
									case "select":
									case "textarea":
										l.autoFocus && n.focus();
										break;
									case "img": l.src && (n.src = l.src);
								}
							}
							break;
						case 6: break;
						case 4: break;
						case 12: break;
						case 13:
							if (t.memoizedState === null) {
								var u = t.alternate;
								if (u !== null) {
									var d = u.memoizedState;
									if (d !== null) {
										var f = d.dehydrated;
										f !== null && yn(f);
									}
								}
							}
							break;
						case 19:
						case 17:
						case 21:
						case 22:
						case 23:
						case 25: break;
						default: throw Error(r(163));
					}
					mc || t.flags & 512 && Sc(t);
				} catch (e) {
					$(t, t.return, e);
				}
			}
			if (t === e) {
				Y = null;
				break;
			}
			if (n = t.sibling, n !== null) {
				n.return = t.return, Y = n;
				break;
			}
			Y = t.return;
		}
	}
	function zc(e) {
		for (; Y !== null;) {
			var t = Y;
			if (t === e) {
				Y = null;
				break;
			}
			var n = t.sibling;
			if (n !== null) {
				n.return = t.return, Y = n;
				break;
			}
			Y = t.return;
		}
	}
	function Bc(e) {
		for (; Y !== null;) {
			var t = Y;
			try {
				switch (t.tag) {
					case 0:
					case 11:
					case 15:
						var n = t.return;
						try {
							xc(4, t);
						} catch (e) {
							$(t, n, e);
						}
						break;
					case 1:
						var r = t.stateNode;
						if (typeof r.componentDidMount == "function") {
							var i = t.return;
							try {
								r.componentDidMount();
							} catch (e) {
								$(t, i, e);
							}
						}
						var a = t.return;
						try {
							Sc(t);
						} catch (e) {
							$(t, a, e);
						}
						break;
					case 5:
						var o = t.return;
						try {
							Sc(t);
						} catch (e) {
							$(t, o, e);
						}
				}
			} catch (e) {
				$(t, t.return, e);
			}
			if (t === e) {
				Y = null;
				break;
			}
			var s = t.sibling;
			if (s !== null) {
				s.return = t.return, Y = s;
				break;
			}
			Y = t.return;
		}
	}
	var Vc = Math.ceil, Hc = S.ReactCurrentDispatcher, Uc = S.ReactCurrentOwner, Wc = S.ReactCurrentBatchConfig, X = 0, Gc = null, Z = null, Kc = 0, qc = 0, Jc = Ki(0), Q = 0, Yc = null, Xc = 0, Zc = 0, Qc = 0, $c = null, el = null, tl = 0, nl = Infinity, rl = null, il = !1, al = null, ol = null, sl = !1, cl = null, ll = 0, ul = 0, dl = null, fl = -1, pl = 0;
	function ml() {
		return X & 6 ? O() : fl === -1 ? fl = O() : fl;
	}
	function hl(e) {
		return e.mode & 1 ? X & 2 && Kc !== 0 ? Kc & -Kc : Fa.transition === null ? (e = j, e === 0 ? (e = window.event, e = e === void 0 ? 16 : Dn(e.type), e) : e) : (pl === 0 && (pl = Kt()), pl) : 1;
	}
	function gl(e, t, n, i) {
		if (50 < ul) throw ul = 0, dl = null, Error(r(185));
		Jt(e, n, i), (!(X & 2) || e !== Gc) && (e === Gc && (!(X & 2) && (Zc |= n), Q === 4 && Sl(e, Kc)), _l(e, i), n === 1 && X === 0 && !(t.mode & 1) && (nl = O() + 500, aa && la()));
	}
	function _l(e, t) {
		var n = e.callbackNode;
		Wt(e, t);
		var r = Ht(e, e === Gc ? Kc : 0);
		if (r === 0) n !== null && Tt(n), e.callbackNode = null, e.callbackPriority = 0;
		else if (t = r & -r, e.callbackPriority !== t) {
			if (n != null && Tt(n), t === 1) e.tag === 0 ? ca(Cl.bind(null, e)) : sa(Cl.bind(null, e)), Oi(function() {
				!(X & 6) && la();
			}), n = null;
			else {
				switch (Zt(r)) {
					case 1:
						n = kt;
						break;
					case 4:
						n = At;
						break;
					case 16:
						n = k;
						break;
					case 536870912:
						n = Mt;
						break;
					default: n = k;
				}
				n = Gl(n, vl.bind(null, e));
			}
			e.callbackPriority = t, e.callbackNode = n;
		}
	}
	function vl(e, t) {
		if (fl = -1, pl = 0, X & 6) throw Error(r(327));
		var n = e.callbackNode;
		if (Rl() && e.callbackNode !== n) return null;
		var i = Ht(e, e === Gc ? Kc : 0);
		if (i === 0) return null;
		if (i & 30 || (i & e.expiredLanes) !== 0 || t) t = jl(e, i);
		else {
			t = i;
			var a = X;
			X |= 2;
			var o = kl();
			(Gc !== e || Kc !== t) && (rl = null, nl = O() + 500, Dl(e, t));
			do
				try {
					Nl();
					break;
				} catch (t) {
					Ol(e, t);
				}
			while (1);
			Va(), Hc.current = o, X = a, Z === null ? (Gc = null, Kc = 0, t = Q) : t = 0;
		}
		if (t !== 0) {
			if (t === 2 && (a = Gt(e), a !== 0 && (i = a, t = yl(e, a))), t === 1) throw n = Yc, Dl(e, 0), Sl(e, i), _l(e, O()), n;
			if (t === 6) Sl(e, i);
			else {
				if (a = e.current.alternate, !(i & 30) && !xl(a) && (t = jl(e, i), t === 2 && (o = Gt(e), o !== 0 && (i = o, t = yl(e, o))), t === 1)) throw n = Yc, Dl(e, 0), Sl(e, i), _l(e, O()), n;
				switch (e.finishedWork = a, e.finishedLanes = i, t) {
					case 0:
					case 1: throw Error(r(345));
					case 2:
						Il(e, el, rl);
						break;
					case 3:
						if (Sl(e, i), (i & 130023424) === i && (t = tl + 500 - O(), 10 < t)) {
							if (Ht(e, 0) !== 0) break;
							if (a = e.suspendedLanes, (a & i) !== i) {
								ml(), e.pingedLanes |= e.suspendedLanes & a;
								break;
							}
							e.timeoutHandle = Ti(Il.bind(null, e, el, rl), t);
							break;
						}
						Il(e, el, rl);
						break;
					case 4:
						if (Sl(e, i), (i & 4194240) === i) break;
						for (t = e.eventTimes, a = -1; 0 < i;) {
							var s = 31 - A(i);
							o = 1 << s, s = t[s], s > a && (a = s), i &= ~o;
						}
						if (i = a, i = O() - i, i = (120 > i ? 120 : 480 > i ? 480 : 1080 > i ? 1080 : 1920 > i ? 1920 : 3e3 > i ? 3e3 : 4320 > i ? 4320 : 1960 * Vc(i / 1960)) - i, 10 < i) {
							e.timeoutHandle = Ti(Il.bind(null, e, el, rl), i);
							break;
						}
						Il(e, el, rl);
						break;
					case 5:
						Il(e, el, rl);
						break;
					default: throw Error(r(329));
				}
			}
		}
		return _l(e, O()), e.callbackNode === n ? vl.bind(null, e) : null;
	}
	function yl(e, t) {
		var n = $c;
		return e.current.memoizedState.isDehydrated && (Dl(e, t).flags |= 256), e = jl(e, t), e !== 2 && (t = el, el = n, t !== null && bl(t)), e;
	}
	function bl(e) {
		el === null ? el = e : el.push.apply(el, e);
	}
	function xl(e) {
		for (var t = e;;) {
			if (t.flags & 16384) {
				var n = t.updateQueue;
				if (n !== null && (n = n.stores, n !== null)) for (var r = 0; r < n.length; r++) {
					var i = n[r], a = i.getSnapshot;
					i = i.value;
					try {
						if (!R(a(), i)) return !1;
					} catch {
						return !1;
					}
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function Sl(e, t) {
		for (t &= ~Qc, t &= ~Zc, e.suspendedLanes |= t, e.pingedLanes &= ~t, e = e.expirationTimes; 0 < t;) {
			var n = 31 - A(t), r = 1 << n;
			e[n] = -1, t &= ~r;
		}
	}
	function Cl(e) {
		if (X & 6) throw Error(r(327));
		Rl();
		var t = Ht(e, 0);
		if (!(t & 1)) return _l(e, O()), null;
		var n = jl(e, t);
		if (e.tag !== 0 && n === 2) {
			var i = Gt(e);
			i !== 0 && (t = i, n = yl(e, i));
		}
		if (n === 1) throw n = Yc, Dl(e, 0), Sl(e, t), _l(e, O()), n;
		if (n === 6) throw Error(r(345));
		return e.finishedWork = e.current.alternate, e.finishedLanes = t, Il(e, el, rl), _l(e, O()), null;
	}
	function wl(e, t) {
		var n = X;
		X |= 1;
		try {
			return e(t);
		} finally {
			X = n, X === 0 && (nl = O() + 500, aa && la());
		}
	}
	function Tl(e) {
		cl !== null && cl.tag === 0 && !(X & 6) && Rl();
		var t = X;
		X |= 1;
		var n = Wc.transition, r = j;
		try {
			if (Wc.transition = null, j = 1, e) return e();
		} finally {
			j = r, Wc.transition = n, X = t, !(X & 6) && la();
		}
	}
	function El() {
		qc = Jc.current, H(Jc);
	}
	function Dl(e, t) {
		e.finishedWork = null, e.finishedLanes = 0;
		var n = e.timeoutHandle;
		if (n !== -1 && (e.timeoutHandle = -1, Ei(n)), Z !== null) for (n = Z.return; n !== null;) {
			var r = n;
			switch (Sa(r), r.tag) {
				case 1:
					r = r.type.childContextTypes, r != null && $i();
					break;
				case 3:
					To(), H(Yi), H(Ji), Ao();
					break;
				case 5:
					Do(r);
					break;
				case 4:
					To();
					break;
				case 13:
					H(G);
					break;
				case 19:
					H(G);
					break;
				case 10:
					Ha(r.type._context);
					break;
				case 22:
				case 23: El();
			}
			n = n.return;
		}
		if (Gc = e, Z = e = Xl(e.current, null), Kc = qc = t, Q = 0, Yc = null, Qc = Zc = Xc = 0, el = $c = null, Ka !== null) {
			for (t = 0; t < Ka.length; t++) if (n = Ka[t], r = n.interleaved, r !== null) {
				n.interleaved = null;
				var i = r.next, a = n.pending;
				if (a !== null) {
					var o = a.next;
					a.next = i, r.next = o;
				}
				n.pending = r;
			}
			Ka = null;
		}
		return e;
	}
	function Ol(e, t) {
		do {
			var n = Z;
			try {
				if (Va(), jo.current = Ss, Po) {
					for (var i = K.memoizedState; i !== null;) {
						var a = i.queue;
						a !== null && (a.pending = null), i = i.next;
					}
					Po = !1;
				}
				if (No = 0, J = q = K = null, Fo = !1, Io = 0, Uc.current = null, n === null || n.return === null) {
					Q = 1, Yc = t, Z = null;
					break;
				}
				a: {
					var o = e, s = n.return, c = n, l = t;
					if (t = Kc, c.flags |= 32768, typeof l == "object" && l && typeof l.then == "function") {
						var u = l, d = c, f = d.tag;
						if (!(d.mode & 1) && (f === 0 || f === 11 || f === 15)) {
							var p = d.alternate;
							p ? (d.updateQueue = p.updateQueue, d.memoizedState = p.memoizedState, d.lanes = p.lanes) : (d.updateQueue = null, d.memoizedState = null);
						}
						var m = Ns(s);
						if (m !== null) {
							m.flags &= -257, Ps(m, s, c, o, t), m.mode & 1 && Ms(o, u, t), t = m, l = u;
							var h = t.updateQueue;
							if (h === null) {
								var g = /* @__PURE__ */ new Set();
								g.add(l), t.updateQueue = g;
							} else h.add(l);
							break a;
						}
						if (!(t & 1)) {
							Ms(o, u, t), Al();
							break a;
						}
						l = Error(r(426));
					} else if (W && c.mode & 1) {
						var _ = Ns(s);
						if (_ !== null) {
							!(_.flags & 65536) && (_.flags |= 256), Ps(_, s, c, o, t), Pa(Es(l, c));
							break a;
						}
					}
					o = l = Es(l, c), Q !== 4 && (Q = 2), $c === null ? $c = [o] : $c.push(o), o = s;
					do {
						switch (o.tag) {
							case 3:
								o.flags |= 65536, t &= -t, o.lanes |= t;
								var v = As(o, l, t);
								no(o, v);
								break a;
							case 1:
								c = l;
								var y = o.type, b = o.stateNode;
								if (!(o.flags & 128) && (typeof y.getDerivedStateFromError == "function" || b !== null && typeof b.componentDidCatch == "function" && (ol === null || !ol.has(b)))) {
									o.flags |= 65536, t &= -t, o.lanes |= t;
									var x = js(o, c, t);
									no(o, x);
									break a;
								}
						}
						o = o.return;
					} while (o !== null);
				}
				Fl(n);
			} catch (e) {
				t = e, Z === n && n !== null && (Z = n = n.return);
				continue;
			}
			break;
		} while (1);
	}
	function kl() {
		var e = Hc.current;
		return Hc.current = Ss, e === null ? Ss : e;
	}
	function Al() {
		(Q === 0 || Q === 3 || Q === 2) && (Q = 4), Gc === null || !(Xc & 268435455) && !(Zc & 268435455) || Sl(Gc, Kc);
	}
	function jl(e, t) {
		var n = X;
		X |= 2;
		var i = kl();
		(Gc !== e || Kc !== t) && (rl = null, Dl(e, t));
		do
			try {
				Ml();
				break;
			} catch (t) {
				Ol(e, t);
			}
		while (1);
		if (Va(), X = n, Hc.current = i, Z !== null) throw Error(r(261));
		return Gc = null, Kc = 0, Q;
	}
	function Ml() {
		for (; Z !== null;) Pl(Z);
	}
	function Nl() {
		for (; Z !== null && !Et();) Pl(Z);
	}
	function Pl(e) {
		var t = Wl(e.alternate, e, qc);
		e.memoizedProps = e.pendingProps, t === null ? Fl(e) : Z = t, Uc.current = null;
	}
	function Fl(e) {
		var t = e;
		do {
			var n = t.alternate;
			if (e = t.return, t.flags & 32768) {
				if (n = fc(n, t), n !== null) {
					n.flags &= 32767, Z = n;
					return;
				}
				if (e !== null) e.flags |= 32768, e.subtreeFlags = 0, e.deletions = null;
				else {
					Q = 6, Z = null;
					return;
				}
			} else if (n = dc(n, t, qc), n !== null) {
				Z = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				Z = t;
				return;
			}
			Z = t = e;
		} while (t !== null);
		Q === 0 && (Q = 5);
	}
	function Il(e, t, n) {
		var r = j, i = Wc.transition;
		try {
			Wc.transition = null, j = 1, Ll(e, t, n, r);
		} finally {
			Wc.transition = i, j = r;
		}
		return null;
	}
	function Ll(e, t, n, i) {
		do
			Rl();
		while (cl !== null);
		if (X & 6) throw Error(r(327));
		n = e.finishedWork;
		var a = e.finishedLanes;
		if (n === null) return null;
		if (e.finishedWork = null, e.finishedLanes = 0, n === e.current) throw Error(r(177));
		e.callbackNode = null, e.callbackPriority = 0;
		var o = n.lanes | n.childLanes;
		if (Yt(e, o), e === Gc && (Z = Gc = null, Kc = 0), !(n.subtreeFlags & 2064) && !(n.flags & 2064) || sl || (sl = !0, Gl(k, function() {
			return Rl(), null;
		})), o = !!(n.flags & 15990), n.subtreeFlags & 15990 || o) {
			o = Wc.transition, Wc.transition = null;
			var s = j;
			j = 1;
			var c = X;
			X |= 4, Uc.current = null, yc(e, n), Pc(n, e), zr(Ci), xn = !!Si, Ci = Si = null, e.current = n, Ic(n, e, a), Dt(), X = c, j = s, Wc.transition = o;
		} else e.current = n;
		if (sl && (sl = !1, cl = e, ll = a), o = e.pendingLanes, o === 0 && (ol = null), Ft(n.stateNode, i), _l(e, O()), t !== null) for (i = e.onRecoverableError, n = 0; n < t.length; n++) a = t[n], i(a.value, {
			componentStack: a.stack,
			digest: a.digest
		});
		if (il) throw il = !1, e = al, al = null, e;
		return ll & 1 && e.tag !== 0 && Rl(), o = e.pendingLanes, o & 1 ? e === dl ? ul++ : (ul = 0, dl = e) : ul = 0, la(), null;
	}
	function Rl() {
		if (cl !== null) {
			var e = Zt(ll), t = Wc.transition, n = j;
			try {
				if (Wc.transition = null, j = 16 > e ? 16 : e, cl === null) var i = !1;
				else {
					if (e = cl, cl = null, ll = 0, X & 6) throw Error(r(331));
					var a = X;
					for (X |= 4, Y = e.current; Y !== null;) {
						var o = Y, s = o.child;
						if (Y.flags & 16) {
							var c = o.deletions;
							if (c !== null) {
								for (var l = 0; l < c.length; l++) {
									var u = c[l];
									for (Y = u; Y !== null;) {
										var d = Y;
										switch (d.tag) {
											case 0:
											case 11:
											case 15: bc(8, d, o);
										}
										var f = d.child;
										if (f !== null) f.return = d, Y = f;
										else for (; Y !== null;) {
											d = Y;
											var p = d.sibling, m = d.return;
											if (Cc(d), d === u) {
												Y = null;
												break;
											}
											if (p !== null) {
												p.return = m, Y = p;
												break;
											}
											Y = m;
										}
									}
								}
								var h = o.alternate;
								if (h !== null) {
									var g = h.child;
									if (g !== null) {
										h.child = null;
										do {
											var _ = g.sibling;
											g.sibling = null, g = _;
										} while (g !== null);
									}
								}
								Y = o;
							}
						}
						if (o.subtreeFlags & 2064 && s !== null) s.return = o, Y = s;
						else b: for (; Y !== null;) {
							if (o = Y, o.flags & 2048) switch (o.tag) {
								case 0:
								case 11:
								case 15: bc(9, o, o.return);
							}
							var v = o.sibling;
							if (v !== null) {
								v.return = o.return, Y = v;
								break b;
							}
							Y = o.return;
						}
					}
					var y = e.current;
					for (Y = y; Y !== null;) {
						s = Y;
						var b = s.child;
						if (s.subtreeFlags & 2064 && b !== null) b.return = s, Y = b;
						else b: for (s = y; Y !== null;) {
							if (c = Y, c.flags & 2048) try {
								switch (c.tag) {
									case 0:
									case 11:
									case 15: xc(9, c);
								}
							} catch (e) {
								$(c, c.return, e);
							}
							if (c === s) {
								Y = null;
								break b;
							}
							var x = c.sibling;
							if (x !== null) {
								x.return = c.return, Y = x;
								break b;
							}
							Y = c.return;
						}
					}
					if (X = a, la(), Pt && typeof Pt.onPostCommitFiberRoot == "function") try {
						Pt.onPostCommitFiberRoot(Nt, e);
					} catch {}
					i = !0;
				}
				return i;
			} finally {
				j = n, Wc.transition = t;
			}
		}
		return !1;
	}
	function zl(e, t, n) {
		t = Es(n, t), t = As(e, t, 1), e = eo(e, t, 1), t = ml(), e !== null && (Jt(e, 1, t), _l(e, t));
	}
	function $(e, t, n) {
		if (e.tag === 3) zl(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				zl(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (ol === null || !ol.has(r))) {
					e = Es(n, e), e = js(t, e, 1), t = eo(t, e, 1), e = ml(), t !== null && (Jt(t, 1, e), _l(t, e));
					break;
				}
			}
			t = t.return;
		}
	}
	function Bl(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), t = ml(), e.pingedLanes |= e.suspendedLanes & n, Gc === e && (Kc & n) === n && (Q === 4 || Q === 3 && (Kc & 130023424) === Kc && 500 > O() - tl ? Dl(e, 0) : Qc |= n), _l(e, t);
	}
	function Vl(e, t) {
		t === 0 && (e.mode & 1 ? (t = Bt, Bt <<= 1, !(Bt & 130023424) && (Bt = 4194304)) : t = 1);
		var n = ml();
		e = Ya(e, t), e !== null && (Jt(e, t, n), _l(e, n));
	}
	function Hl(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), Vl(e, n);
	}
	function Ul(e, t) {
		var n = 0;
		switch (e.tag) {
			case 13:
				var i = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				i = e.stateNode;
				break;
			default: throw Error(r(314));
		}
		i !== null && i.delete(t), Vl(e, n);
	}
	var Wl = function(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps || Yi.current) Is = !0;
			else {
				if ((e.lanes & n) === 0 && !(t.flags & 128)) return Is = !1, ac(e, t, n);
				Is = !!(e.flags & 131072);
			}
		} else Is = !1, W && t.flags & 1048576 && ba(t, pa, t.index);
		switch (t.lanes = 0, t.tag) {
			case 2:
				var i = t.type;
				rc(e, t), e = t.pendingProps;
				var a = Zi(t, Ji.current);
				Wa(t, n), a = Bo(null, t, i, e, a, n);
				var o = Vo();
				return t.flags |= 1, typeof a == "object" && a && typeof a.render == "function" && a.$$typeof === void 0 ? (t.tag = 1, t.memoizedState = null, t.updateQueue = null, Qi(i) ? (o = !0, na(t)) : o = !1, t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, Za(t), a.updater = so, t.stateNode = a, a._reactInternals = t, fo(t, i, e, n), t = Gs(null, t, i, !0, o, n)) : (t.tag = 0, W && o && xa(t), Ls(null, t, a, n), t = t.child), t;
			case 16:
				i = t.elementType;
				a: {
					switch (rc(e, t), e = t.pendingProps, a = i._init, i = a(i._payload), t.type = i, a = t.tag = Yl(i), e = Ia(i, e), a) {
						case 0:
							t = Us(null, t, i, e, n);
							break a;
						case 1:
							t = Ws(null, t, i, e, n);
							break a;
						case 11:
							t = Rs(null, t, i, e, n);
							break a;
						case 14:
							t = zs(null, t, i, Ia(i.type, e), n);
							break a;
					}
					throw Error(r(306, i, ""));
				}
				return t;
			case 0: return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : Ia(i, a), Us(e, t, i, a, n);
			case 1: return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : Ia(i, a), Ws(e, t, i, a, n);
			case 3:
				a: {
					if (Ks(t), e === null) throw Error(r(387));
					i = t.pendingProps, o = t.memoizedState, a = o.element, Qa(e, t), ro(t, i, null, n);
					var s = t.memoizedState;
					if (i = s.element, o.isDehydrated) {
						if (o = {
							element: i,
							isDehydrated: !1,
							cache: s.cache,
							pendingSuspenseBoundaries: s.pendingSuspenseBoundaries,
							transitions: s.transitions
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							a = Es(Error(r(423)), t), t = qs(e, t, i, n, a);
							break a;
						}
						if (i !== a) {
							a = Es(Error(r(424)), t), t = qs(e, t, i, n, a);
							break a;
						}
						for (wa = ji(t.stateNode.containerInfo.firstChild), Ca = t, W = !0, Ta = null, n = vo(t, null, i, n), t.child = n; n;) n.flags = n.flags & -3 | 4096, n = n.sibling;
					} else {
						if (Na(), i === a) {
							t = ic(e, t, n);
							break a;
						}
						Ls(e, t, i, n);
					}
					t = t.child;
				}
				return t;
			case 5: return Eo(t), e === null && ka(t), i = t.type, a = t.pendingProps, o = e === null ? null : e.memoizedProps, s = a.children, wi(i, a) ? s = null : o !== null && wi(i, o) && (t.flags |= 32), Hs(e, t), Ls(e, t, s, n), t.child;
			case 6: return e === null && ka(t), null;
			case 13: return Xs(e, t, n);
			case 4: return wo(t, t.stateNode.containerInfo), i = t.pendingProps, e === null ? t.child = _o(t, null, i, n) : Ls(e, t, i, n), t.child;
			case 11: return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : Ia(i, a), Rs(e, t, i, a, n);
			case 7: return Ls(e, t, t.pendingProps, n), t.child;
			case 8: return Ls(e, t, t.pendingProps.children, n), t.child;
			case 12: return Ls(e, t, t.pendingProps.children, n), t.child;
			case 10:
				a: {
					if (i = t.type._context, a = t.pendingProps, o = t.memoizedProps, s = a.value, U(La, i._currentValue), i._currentValue = s, o !== null) {
						if (R(o.value, s)) {
							if (o.children === a.children && !Yi.current) {
								t = ic(e, t, n);
								break a;
							}
						} else for (o = t.child, o !== null && (o.return = t); o !== null;) {
							var c = o.dependencies;
							if (c !== null) {
								s = o.child;
								for (var l = c.firstContext; l !== null;) {
									if (l.context === i) {
										if (o.tag === 1) {
											l = $a(-1, n & -n), l.tag = 2;
											var u = o.updateQueue;
											if (u !== null) {
												u = u.shared;
												var d = u.pending;
												d === null ? l.next = l : (l.next = d.next, d.next = l), u.pending = l;
											}
										}
										o.lanes |= n, l = o.alternate, l !== null && (l.lanes |= n), Ua(o.return, n, t), c.lanes |= n;
										break;
									}
									l = l.next;
								}
							} else if (o.tag === 10) s = o.type === t.type ? null : o.child;
							else if (o.tag === 18) {
								if (s = o.return, s === null) throw Error(r(341));
								s.lanes |= n, c = s.alternate, c !== null && (c.lanes |= n), Ua(s, n, t), s = o.sibling;
							} else s = o.child;
							if (s !== null) s.return = o;
							else for (s = o; s !== null;) {
								if (s === t) {
									s = null;
									break;
								}
								if (o = s.sibling, o !== null) {
									o.return = s.return, s = o;
									break;
								}
								s = s.return;
							}
							o = s;
						}
					}
					Ls(e, t, a.children, n), t = t.child;
				}
				return t;
			case 9: return a = t.type, i = t.pendingProps.children, Wa(t, n), a = Ga(a), i = i(a), t.flags |= 1, Ls(e, t, i, n), t.child;
			case 14: return i = t.type, a = Ia(i, t.pendingProps), a = Ia(i.type, a), zs(e, t, i, a, n);
			case 15: return Bs(e, t, t.type, t.pendingProps, n);
			case 17: return i = t.type, a = t.pendingProps, a = t.elementType === i ? a : Ia(i, a), rc(e, t), t.tag = 1, Qi(i) ? (e = !0, na(t)) : e = !1, Wa(t, n), lo(t, i, a), fo(t, i, a, n), Gs(null, t, i, !0, e, n);
			case 19: return nc(e, t, n);
			case 22: return Vs(e, t, n);
		}
		throw Error(r(156, t.tag));
	};
	function Gl(e, t) {
		return wt(e, t);
	}
	function Kl(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function ql(e, t, n, r) {
		return new Kl(e, t, n, r);
	}
	function Jl(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function Yl(e) {
		if (typeof e == "function") return +!!Jl(e);
		if (e != null) {
			if (e = e.$$typeof, e === re) return 11;
			if (e === oe) return 14;
		}
		return 2;
	}
	function Xl(e, t) {
		var n = e.alternate;
		return n === null ? (n = ql(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 14680064, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n;
	}
	function Zl(e, t, n, i, a, o) {
		var s = 2;
		if (i = e, typeof e == "function") Jl(e) && (s = 1);
		else if (typeof e == "string") s = 5;
		else a: switch (e) {
			case T: return Ql(n.children, a, o, t);
			case E:
				s = 8, a |= 8;
				break;
			case ee: return e = ql(12, n, t, a | 2), e.elementType = ee, e.lanes = o, e;
			case ie: return e = ql(13, n, t, a), e.elementType = ie, e.lanes = o, e;
			case ae: return e = ql(19, n, t, a), e.elementType = ae, e.lanes = o, e;
			case le: return $l(n, a, o, t);
			default:
				if (typeof e == "object" && e) switch (e.$$typeof) {
					case te:
						s = 10;
						break a;
					case ne:
						s = 9;
						break a;
					case re:
						s = 11;
						break a;
					case oe:
						s = 14;
						break a;
					case ce:
						s = 16, i = null;
						break a;
				}
				throw Error(r(130, e == null ? e : typeof e, ""));
		}
		return t = ql(s, n, t, a), t.elementType = e, t.type = i, t.lanes = o, t;
	}
	function Ql(e, t, n, r) {
		return e = ql(7, e, r, t), e.lanes = n, e;
	}
	function $l(e, t, n, r) {
		return e = ql(22, e, r, t), e.elementType = le, e.lanes = n, e.stateNode = { isHidden: !1 }, e;
	}
	function eu(e, t, n) {
		return e = ql(6, e, null, t), e.lanes = n, e;
	}
	function tu(e, t, n) {
		return t = ql(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	function nu(e, t, n, r, i) {
		this.tag = t, this.containerInfo = e, this.finishedWork = this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.pendingContext = this.context = null, this.callbackPriority = 0, this.eventTimes = qt(0), this.expirationTimes = qt(-1), this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = qt(0), this.identifierPrefix = r, this.onRecoverableError = i, this.mutableSourceEagerHydrationData = null;
	}
	function ru(e, t, n, r, i, a, o, s, c) {
		return e = new nu(e, t, n, s, c), t === 1 ? (t = 1, !0 === a && (t |= 8)) : t = 0, a = ql(3, null, null, t), e.current = a, a.stateNode = e, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: null,
			transitions: null,
			pendingSuspenseBoundaries: null
		}, Za(a), e;
	}
	function iu(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: w,
			key: r == null ? null : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	function au(e) {
		if (!e) return qi;
		e = e._reactInternals;
		a: {
			if (vt(e) !== e || e.tag !== 1) throw Error(r(170));
			var t = e;
			do {
				switch (t.tag) {
					case 3:
						t = t.stateNode.context;
						break a;
					case 1: if (Qi(t.type)) {
						t = t.stateNode.__reactInternalMemoizedMergedChildContext;
						break a;
					}
				}
				t = t.return;
			} while (t !== null);
			throw Error(r(171));
		}
		if (e.tag === 1) {
			var n = e.type;
			if (Qi(n)) return ta(e, n, t);
		}
		return t;
	}
	function ou(e, t, n, r, i, a, o, s, c) {
		return e = ru(n, r, !0, e, i, a, o, s, c), e.context = au(null), n = e.current, r = ml(), i = hl(n), a = $a(r, i), a.callback = t ?? null, eo(n, a, i), e.current.lanes = i, Jt(e, i, r), _l(e, r), e;
	}
	function su(e, t, n, r) {
		var i = t.current, a = ml(), o = hl(i);
		return n = au(n), t.context === null ? t.context = n : t.pendingContext = n, t = $a(a, o), t.payload = { element: e }, r = r === void 0 ? null : r, r !== null && (t.callback = r), e = eo(i, t, o), e !== null && (gl(e, i, o, a), to(e, i, o)), o;
	}
	function cu(e) {
		if (e = e.current, !e.child) return null;
		switch (e.child.tag) {
			case 5: return e.child.stateNode;
			default: return e.child.stateNode;
		}
	}
	function lu(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function uu(e, t) {
		lu(e, t), (e = e.alternate) && lu(e, t);
	}
	function du() {
		return null;
	}
	var fu = typeof reportError == "function" ? reportError : function(e) {
		console.error(e);
	};
	function pu(e) {
		this._internalRoot = e;
	}
	mu.prototype.render = pu.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(r(409));
		su(e, t, null, null);
	}, mu.prototype.unmount = pu.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			Tl(function() {
				su(null, e, null, null);
			}), t[Ii] = null;
		}
	};
	function mu(e) {
		this._internalRoot = e;
	}
	mu.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = en();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < un.length && t !== 0 && t < un[n].priority; n++);
			un.splice(n, 0, e), n === 0 && mn(e);
		}
	};
	function hu(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function gu(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11 && (e.nodeType !== 8 || e.nodeValue !== " react-mount-point-unstable "));
	}
	function _u() {}
	function vu(e, t, n, r, i) {
		if (i) {
			if (typeof r == "function") {
				var a = r;
				r = function() {
					var e = cu(o);
					a.call(e);
				};
			}
			var o = ou(t, r, e, 0, null, !1, !1, "", _u);
			return e._reactRootContainer = o, e[Ii] = o.current, ui(e.nodeType === 8 ? e.parentNode : e), Tl(), o;
		}
		for (; i = e.lastChild;) e.removeChild(i);
		if (typeof r == "function") {
			var s = r;
			r = function() {
				var e = cu(c);
				s.call(e);
			};
		}
		var c = ru(e, 0, !1, null, null, !1, !1, "", _u);
		return e._reactRootContainer = c, e[Ii] = c.current, ui(e.nodeType === 8 ? e.parentNode : e), Tl(function() {
			su(t, c, n, r);
		}), c;
	}
	function yu(e, t, n, r, i) {
		var a = n._reactRootContainer;
		if (a) {
			var o = a;
			if (typeof i == "function") {
				var s = i;
				i = function() {
					var e = cu(o);
					s.call(e);
				};
			}
			su(t, o, e, i);
		} else o = vu(n, t, e, i, r);
		return cu(o);
	}
	Qt = function(e) {
		switch (e.tag) {
			case 3:
				var t = e.stateNode;
				if (t.current.memoizedState.isDehydrated) {
					var n = Vt(t.pendingLanes);
					n !== 0 && (Xt(t, n | 1), _l(t, O()), !(X & 6) && (nl = O() + 500, la()));
				}
				break;
			case 13: Tl(function() {
				var t = Ya(e, 1);
				t !== null && gl(t, e, 1, ml());
			}), uu(e, 1);
		}
	}, $t = function(e) {
		if (e.tag === 13) {
			var t = Ya(e, 134217728);
			t !== null && gl(t, e, 134217728, ml()), uu(e, 134217728);
		}
	}, M = function(e) {
		if (e.tag === 13) {
			var t = hl(e), n = Ya(e, t);
			n !== null && gl(n, e, t, ml()), uu(e, t);
		}
	}, en = function() {
		return j;
	}, tn = function(e, t) {
		var n = j;
		try {
			return j = e, t();
		} finally {
			j = n;
		}
	}, Ze = function(e, t, n) {
		switch (t) {
			case "input":
				if (Oe(e, n), t = n.name, n.type === "radio" && t != null) {
					for (n = e; n.parentNode;) n = n.parentNode;
					for (n = n.querySelectorAll("input[name=" + JSON.stringify("" + t) + "][type=\"radio\"]"), t = 0; t < n.length; t++) {
						var i = n[t];
						if (i !== e && i.form === e.form) {
							var a = Ui(i);
							if (!a) throw Error(r(90));
							Ce(i), Oe(i, a);
						}
					}
				}
				break;
			case "textarea":
				Fe(e, n);
				break;
			case "select": t = n.value, t != null && Me(e, !!n.multiple, t, !1);
		}
	}, rt = wl, it = Tl;
	var bu = {
		usingClientEntryPoint: !1,
		Events: [
			Vi,
			Hi,
			Ui,
			tt,
			nt,
			wl
		]
	}, xu = {
		findFiberByHostInstance: Bi,
		bundleType: 0,
		version: "18.2.0",
		rendererPackageName: "react-dom"
	}, Su = {
		bundleType: xu.bundleType,
		version: xu.version,
		rendererPackageName: xu.rendererPackageName,
		rendererConfig: xu.rendererConfig,
		overrideHookState: null,
		overrideHookStateDeletePath: null,
		overrideHookStateRenamePath: null,
		overrideProps: null,
		overridePropsDeletePath: null,
		overridePropsRenamePath: null,
		setErrorHandler: null,
		setSuspenseHandler: null,
		scheduleUpdate: null,
		currentDispatcherRef: S.ReactCurrentDispatcher,
		findHostInstanceByFiber: function(e) {
			return e = St(e), e === null ? null : e.stateNode;
		},
		findFiberByHostInstance: xu.findFiberByHostInstance || du,
		findHostInstancesForRefresh: null,
		scheduleRefresh: null,
		scheduleRoot: null,
		setRefreshHandler: null,
		getCurrentFiber: null,
		reconcilerVersion: "18.2.0-next-9e3b772b8-20220608"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var Cu = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!Cu.isDisabled && Cu.supportsFiber) try {
			Nt = Cu.inject(Su), Pt = Cu;
		} catch {}
	}
	e.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = bu, e.createPortal = function(e, t) {
		var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!hu(t)) throw Error(r(200));
		return iu(e, t, null, n);
	}, e.createRoot = function(e, t) {
		if (!hu(e)) throw Error(r(299));
		var n = !1, i = "", a = fu;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (i = t.identifierPrefix), t.onRecoverableError !== void 0 && (a = t.onRecoverableError)), t = ru(e, 1, !1, null, null, n, !1, i, a), e[Ii] = t.current, ui(e.nodeType === 8 ? e.parentNode : e), new pu(t);
	}, e.findDOMNode = function(e) {
		if (e == null) return null;
		if (e.nodeType === 1) return e;
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(r(188)) : (e = Object.keys(e).join(","), Error(r(268, e)));
		return e = St(t), e = e === null ? null : e.stateNode, e;
	}, e.flushSync = function(e) {
		return Tl(e);
	}, e.hydrate = function(e, t, n) {
		if (!gu(t)) throw Error(r(200));
		return yu(null, e, t, !0, n);
	}, e.hydrateRoot = function(e, t, n) {
		if (!hu(e)) throw Error(r(405));
		var i = n != null && n.hydratedSources || null, a = !1, o = "", s = fu;
		if (n != null && (!0 === n.unstable_strictMode && (a = !0), n.identifierPrefix !== void 0 && (o = n.identifierPrefix), n.onRecoverableError !== void 0 && (s = n.onRecoverableError)), t = ou(t, null, e, 1, n ?? null, a, !1, o, s), e[Ii] = t.current, ui(e), i) for (e = 0; e < i.length; e++) n = i[e], a = n._getVersion, a = a(n._source), t.mutableSourceEagerHydrationData == null ? t.mutableSourceEagerHydrationData = [n, a] : t.mutableSourceEagerHydrationData.push(n, a);
		return new mu(t);
	}, e.render = function(e, t, n) {
		if (!gu(t)) throw Error(r(200));
		return yu(null, e, t, !1, n);
	}, e.unmountComponentAtNode = function(e) {
		if (!gu(e)) throw Error(r(40));
		return e._reactRootContainer ? (Tl(function() {
			yu(null, null, e, !1, function() {
				e._reactRootContainer = null, e[Ii] = null;
			});
		}), !0) : !1;
	}, e.unstable_batchedUpdates = wl, e.unstable_renderSubtreeIntoContainer = function(e, t, n, i) {
		if (!gu(n)) throw Error(r(200));
		if (e == null || e._reactInternals === void 0) throw Error(r(38));
		return yu(e, t, n, !1, i);
	}, e.version = "18.2.0-next-9e3b772b8-20220608";
})), le = /* @__PURE__ */ d(((e, t) => {
	function n() {
		if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function")) try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = ce();
})), ue = { disabled: !1 }, de = C.createContext(null), D = function(e) {
	return e.scrollTop;
}, fe = /* @__PURE__ */ p(le()), pe = "unmounted", me = "exited", he = "entering", ge = "entered", _e = "exiting", ve = /*#__PURE__*/ function(e) {
	te(t, e);
	function t(t, n) {
		var r = e.call(this, t, n) || this, i = n, a = i && !i.isMounting ? t.enter : t.appear, o;
		return r.appearStatus = null, t.in ? a ? (o = me, r.appearStatus = he) : o = ge : o = t.unmountOnExit || t.mountOnEnter ? pe : me, r.state = { status: o }, r.nextCallback = null, r;
	}
	t.getDerivedStateFromProps = function(e, t) {
		return e.in && t.status === "unmounted" ? { status: me } : null;
	};
	var n = t.prototype;
	return n.componentDidMount = function() {
		this.updateStatus(!0, this.appearStatus);
	}, n.componentDidUpdate = function(e) {
		var t = null;
		if (e !== this.props) {
			var n = this.state.status;
			this.props.in ? n !== "entering" && n !== "entered" && (t = he) : (n === "entering" || n === "entered") && (t = _e);
		}
		this.updateStatus(!1, t);
	}, n.componentWillUnmount = function() {
		this.cancelNextCallback();
	}, n.getTimeouts = function() {
		var e = this.props.timeout, t = n = r = e, n, r;
		return e != null && typeof e != "number" && (t = e.exit, n = e.enter, r = e.appear === void 0 ? n : e.appear), {
			exit: t,
			enter: n,
			appear: r
		};
	}, n.updateStatus = function(e, t) {
		if (e === void 0 && (e = !1), t !== null) {
			if (this.cancelNextCallback(), t === "entering") {
				if (this.props.unmountOnExit || this.props.mountOnEnter) {
					var n = this.props.nodeRef ? this.props.nodeRef.current : fe.findDOMNode(this);
					n && D(n);
				}
				this.performEnter(e);
			} else this.performExit();
		} else this.props.unmountOnExit && this.state.status === "exited" && this.setState({ status: pe });
	}, n.performEnter = function(e) {
		var t = this, n = this.props.enter, r = this.context ? this.context.isMounting : e, i = this.props.nodeRef ? [r] : [fe.findDOMNode(this), r], a = i[0], o = i[1], s = this.getTimeouts(), c = r ? s.appear : s.enter;
		if (!e && !n || ue.disabled) {
			this.safeSetState({ status: ge }, function() {
				t.props.onEntered(a);
			});
			return;
		}
		this.props.onEnter(a, o), this.safeSetState({ status: he }, function() {
			t.props.onEntering(a, o), t.onTransitionEnd(c, function() {
				t.safeSetState({ status: ge }, function() {
					t.props.onEntered(a, o);
				});
			});
		});
	}, n.performExit = function() {
		var e = this, t = this.props.exit, n = this.getTimeouts(), r = this.props.nodeRef ? void 0 : fe.findDOMNode(this);
		if (!t || ue.disabled) {
			this.safeSetState({ status: me }, function() {
				e.props.onExited(r);
			});
			return;
		}
		this.props.onExit(r), this.safeSetState({ status: _e }, function() {
			e.props.onExiting(r), e.onTransitionEnd(n.exit, function() {
				e.safeSetState({ status: me }, function() {
					e.props.onExited(r);
				});
			});
		});
	}, n.cancelNextCallback = function() {
		this.nextCallback !== null && (this.nextCallback.cancel(), this.nextCallback = null);
	}, n.safeSetState = function(e, t) {
		t = this.setNextCallback(t), this.setState(e, t);
	}, n.setNextCallback = function(e) {
		var t = this, n = !0;
		return this.nextCallback = function(r) {
			n && (n = !1, t.nextCallback = null, e(r));
		}, this.nextCallback.cancel = function() {
			n = !1;
		}, this.nextCallback;
	}, n.onTransitionEnd = function(e, t) {
		this.setNextCallback(t);
		var n = this.props.nodeRef ? this.props.nodeRef.current : fe.findDOMNode(this), r = e == null && !this.props.addEndListener;
		if (!n || r) {
			setTimeout(this.nextCallback, 0);
			return;
		}
		if (this.props.addEndListener) {
			var i = this.props.nodeRef ? [this.nextCallback] : [n, this.nextCallback], a = i[0], o = i[1];
			this.props.addEndListener(a, o);
		}
		e != null && setTimeout(this.nextCallback, e);
	}, n.render = function() {
		var e = this.state.status;
		if (e === "unmounted") return null;
		var t = this.props, n = t.children;
		t.in, t.mountOnEnter, t.unmountOnExit, t.appear, t.enter, t.exit, t.timeout, t.addEndListener, t.onEnter, t.onEntering, t.onEntered, t.onExit, t.onExiting, t.onExited, t.nodeRef;
		var r = E(t, [
			"children",
			"in",
			"mountOnEnter",
			"unmountOnExit",
			"appear",
			"enter",
			"exit",
			"timeout",
			"addEndListener",
			"onEnter",
			"onEntering",
			"onEntered",
			"onExit",
			"onExiting",
			"onExited",
			"nodeRef"
		]);
		return /*#__PURE__*/ C.createElement(de.Provider, { value: null }, typeof n == "function" ? n(e, r) : C.cloneElement(C.Children.only(n), r));
	}, t;
}(C.Component);
ve.contextType = de, ve.propTypes = {};
function ye() {}
ve.defaultProps = {
	in: !1,
	mountOnEnter: !1,
	unmountOnExit: !1,
	appear: !1,
	enter: !0,
	exit: !0,
	onEnter: ye,
	onEntering: ye,
	onEntered: ye,
	onExit: ye,
	onExiting: ye,
	onExited: ye
}, ve.UNMOUNTED = pe, ve.EXITED = me, ve.ENTERING = he, ve.ENTERED = ge, ve.EXITING = _e;
var be = function(e, t) {
	return e && t && t.split(" ").forEach(function(t) {
		return re(e, t);
	});
}, xe = function(e, t) {
	return e && t && t.split(" ").forEach(function(t) {
		return ae(e, t);
	});
}, Se = /*#__PURE__*/ function(e) {
	te(t, e);
	function t() {
		var t, n = [...arguments];
		return t = e.call.apply(e, [this].concat(n)) || this, t.appliedClasses = {
			appear: {},
			enter: {},
			exit: {}
		}, t.onEnter = function(e, n) {
			var r = t.resolveArguments(e, n), i = r[0], a = r[1];
			t.removeClasses(i, "exit"), t.addClass(i, a ? "appear" : "enter", "base"), t.props.onEnter && t.props.onEnter(e, n);
		}, t.onEntering = function(e, n) {
			var r = t.resolveArguments(e, n), i = r[0], a = r[1] ? "appear" : "enter";
			t.addClass(i, a, "active"), t.props.onEntering && t.props.onEntering(e, n);
		}, t.onEntered = function(e, n) {
			var r = t.resolveArguments(e, n), i = r[0], a = r[1] ? "appear" : "enter";
			t.removeClasses(i, a), t.addClass(i, a, "done"), t.props.onEntered && t.props.onEntered(e, n);
		}, t.onExit = function(e) {
			var n = t.resolveArguments(e)[0];
			t.removeClasses(n, "appear"), t.removeClasses(n, "enter"), t.addClass(n, "exit", "base"), t.props.onExit && t.props.onExit(e);
		}, t.onExiting = function(e) {
			var n = t.resolveArguments(e)[0];
			t.addClass(n, "exit", "active"), t.props.onExiting && t.props.onExiting(e);
		}, t.onExited = function(e) {
			var n = t.resolveArguments(e)[0];
			t.removeClasses(n, "exit"), t.addClass(n, "exit", "done"), t.props.onExited && t.props.onExited(e);
		}, t.resolveArguments = function(e, n) {
			return t.props.nodeRef ? [t.props.nodeRef.current, e] : [e, n];
		}, t.getClassNames = function(e) {
			var n = t.props.classNames, r = typeof n == "string", i = r && n ? n + "-" : "", a = r ? "" + i + e : n[e];
			return {
				baseClassName: a,
				activeClassName: r ? a + "-active" : n[e + "Active"],
				doneClassName: r ? a + "-done" : n[e + "Done"]
			};
		}, t;
	}
	var n = t.prototype;
	return n.addClass = function(e, t, n) {
		var r = this.getClassNames(t)[n + "ClassName"], i = this.getClassNames("enter").doneClassName;
		t === "appear" && n === "done" && i && (r += " " + i), n === "active" && e && D(e), r && (this.appliedClasses[t][n] = r, be(e, r));
	}, n.removeClasses = function(e, t) {
		var n = this.appliedClasses[t], r = n.base, i = n.active, a = n.done;
		this.appliedClasses[t] = {}, r && xe(e, r), i && xe(e, i), a && xe(e, a);
	}, n.render = function() {
		var e = this.props;
		e.classNames;
		var t = E(e, ["classNames"]);
		return /*#__PURE__*/ C.createElement(ve, T({}, t, {
			onEnter: this.onEnter,
			onEntered: this.onEntered,
			onEntering: this.onEntering,
			onExit: this.onExit,
			onExiting: this.onExiting,
			onExited: this.onExited
		}));
	}, t;
}(C.Component);
Se.defaultProps = { classNames: "" }, Se.propTypes = {};
function Ce(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
function we(e, t) {
	var n = function(e) {
		return t && (0, C.isValidElement)(e) ? t(e) : e;
	}, r = Object.create(null);
	return e && C.Children.map(e, function(e) {
		return e;
	}).forEach(function(e) {
		r[e.key] = n(e);
	}), r;
}
function Te(e, t) {
	e ||= {}, t ||= {};
	function n(n) {
		return n in t ? t[n] : e[n];
	}
	var r = Object.create(null), i = [];
	for (var a in e) a in t ? i.length && (r[a] = i, i = []) : i.push(a);
	var o, s = {};
	for (var c in t) {
		if (r[c]) for (o = 0; o < r[c].length; o++) {
			var l = r[c][o];
			s[r[c][o]] = n(l);
		}
		s[c] = n(c);
	}
	for (o = 0; o < i.length; o++) s[i[o]] = n(i[o]);
	return s;
}
function Ee(e, t, n) {
	return n[t] == null ? e.props[t] : n[t];
}
function De(e, t) {
	return we(e.children, function(n) {
		return (0, C.cloneElement)(n, {
			onExited: t.bind(null, n),
			in: !0,
			appear: Ee(n, "appear", e),
			enter: Ee(n, "enter", e),
			exit: Ee(n, "exit", e)
		});
	});
}
function Oe(e, t, n) {
	var r = we(e.children), i = Te(t, r);
	return Object.keys(i).forEach(function(a) {
		var o = i[a];
		if ((0, C.isValidElement)(o)) {
			var s = a in t, c = a in r, l = t[a], u = (0, C.isValidElement)(l) && !l.props.in;
			c && (!s || u) ? i[a] = (0, C.cloneElement)(o, {
				onExited: n.bind(null, o),
				in: !0,
				exit: Ee(o, "exit", e),
				enter: Ee(o, "enter", e)
			}) : !c && s && !u ? i[a] = (0, C.cloneElement)(o, { in: !1 }) : c && s && (0, C.isValidElement)(l) && (i[a] = (0, C.cloneElement)(o, {
				onExited: n.bind(null, o),
				in: l.props.in,
				exit: Ee(o, "exit", e),
				enter: Ee(o, "enter", e)
			}));
		}
	}), i;
}
var ke = Object.values || function(e) {
	return Object.keys(e).map(function(t) {
		return e[t];
	});
}, Ae = {
	component: "div",
	childFactory: function(e) {
		return e;
	}
}, je = /*#__PURE__*/ function(e) {
	te(t, e);
	function t(t, n) {
		var r = e.call(this, t, n) || this;
		return r.state = {
			contextValue: { isMounting: !0 },
			handleExited: r.handleExited.bind(Ce(r)),
			firstRender: !0
		}, r;
	}
	var n = t.prototype;
	return n.componentDidMount = function() {
		this.mounted = !0, this.setState({ contextValue: { isMounting: !1 } });
	}, n.componentWillUnmount = function() {
		this.mounted = !1;
	}, t.getDerivedStateFromProps = function(e, t) {
		var n = t.children, r = t.handleExited;
		return {
			children: t.firstRender ? De(e, r) : Oe(e, n, r),
			firstRender: !1
		};
	}, n.handleExited = function(e, t) {
		var n = we(this.props.children);
		e.key in n || (e.props.onExited && e.props.onExited(t), this.mounted && this.setState(function(t) {
			var n = T({}, t.children);
			return delete n[e.key], { children: n };
		}));
	}, n.render = function() {
		var e = this.props, t = e.component, n = e.childFactory, r = E(e, ["component", "childFactory"]), i = this.state.contextValue, a = ke(this.state.children).map(n);
		return delete r.appear, delete r.enter, delete r.exit, t === null ? /*#__PURE__*/ C.createElement(de.Provider, { value: i }, a) : /*#__PURE__*/ C.createElement(de.Provider, { value: i }, /*#__PURE__*/ C.createElement(t, r, a));
	}, t;
}(C.Component);
je.propTypes = {}, je.defaultProps = Ae;
var Me = Object.prototype.toString;
function Ne(e) {
	return Me.call(e) === "[object Array]";
}
function Pe(e) {
	return Me.call(e) === "[object Object]";
}
function Fe(e) {
	return Me.call(e) === "[object String]";
}
function Ie(e) {
	return Me.call(e) === "[object Number]" && e === e;
}
function Le(e) {
	return e === void 0;
}
var Re = "__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED", ze = fe.default, Be, Ve = Number(ze.version?.split(".")[0]) > 17, He = (e) => {
	Pe(ze[Re]) && (ze[Re].usingClientEntryPoint = e);
}, Ue;
try {
	Ue = ze.createRoot;
} catch {}
Be = Ve && Ue ? (e, t) => {
	He(!0);
	let n = Ue(t);
	return He(!1), n.render(e), n._unmount = function() {
		setTimeout(() => {
			var e;
			n == null || (e = n.unmount) == null || e.call(n);
		});
	}, n;
} : function(e, t) {
	return ze.render(e, t), {
		render: (e) => {
			ze.render(e, t);
		},
		_unmount() {
			ze.unmountComponentAtNode(t);
		}
	};
};
var We = Be;
function Ge(e) {
	return e?.id ? e?.id : `arco_notice_id_${Math.random().toFixed(10).slice(2)}`;
}
var Ke = class extends C.Component {
	remove(e) {
		this.setState((t) => ({ notices: t.notices.filter((t) => t.id !== e) }));
	}
	constructor(e) {
		super(e), this.add = (e) => {
			let t = Ge(e);
			return this.setState((n) => {
				let r = n.notices;
				return e.id && ~r.findIndex((t) => t.id === e.id) ? (this.update(e), n) : {
					notices: r.concat(v(g({}, e), { id: t })),
					position: e.position
				};
			}), t;
		}, this.update = (e) => {
			this.setState((t) => ({ notices: t.notices.map((t) => e.id === t.id ? (e.update = !0, e) : t) }), () => {
				let t = this.state.notices.map((t) => (e.id === t.id && t.update && delete t.update, t));
				this.setState({ notices: t });
			});
		}, this.clear = () => {
			this.setState({ notices: [] });
		}, this.state = {
			notices: [],
			position: "topRight"
		}, this.remove = this.remove.bind(this);
	}
};
function qe(e) {
	"@babel/helpers - typeof";
	return qe = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, qe(e);
}
function Je(e, t) {
	if (qe(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (qe(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
function Ye(e) {
	var t = Je(e, "string");
	return qe(t) == "symbol" ? t : t + "";
}
function Xe(e, t, n) {
	return (t = Ye(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
var Ze = (0, C.createContext)({ prefixCls: "lv" });
function Qe(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function $e(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Qe(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Qe(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function et(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = $e($e({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-lv-message-info` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		viewBox: "0 0 25 24",
		stroke: "currentColor"
	}, o), /*#__PURE__*/ C.createElement("path", {
		fill: "#2668FF",
		fillRule: "evenodd",
		d: "M22.5 12c0 5.523-4.477 10-10 10s-10-4.477-10-10 4.477-10 10-10 10 4.477 10 10Zm-11-4.5A.5.5 0 0 1 12 7h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1Zm-1 7.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h4a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5h-1v-4.5a.5.5 0 0 0-.5-.5h-2a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h.5v3h-1Z",
		clipRule: "evenodd"
	}));
}
var tt = /*#__PURE__*/ C.forwardRef(et);
tt.defaultProps = { isIcon: !0 }, tt.displayName = "IconLvMessageInfo";
function nt(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function rt(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? nt(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : nt(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function it(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = rt(rt({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-lv-message-error` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		viewBox: "0 0 25 24",
		stroke: "currentColor"
	}, o), /*#__PURE__*/ C.createElement("path", {
		fill: "#FF303D",
		fillRule: "evenodd",
		d: "M12.5 22c5.523 0 10-4.477 10-10s-4.477-10-10-10-10 4.477-10 10 4.477 10 10 10ZM8.146 8.354a.5.5 0 0 0 0 .707L11.086 12l-2.94 2.94a.5.5 0 0 0 0 .706l.708.708a.5.5 0 0 0 .707 0l2.939-2.94 2.94 2.94a.5.5 0 0 0 .706 0l.708-.708a.5.5 0 0 0 0-.707L13.914 12l2.94-2.94a.5.5 0 0 0 0-.706l-.708-.708a.5.5 0 0 0-.707 0l-2.939 2.94-2.94-2.94a.5.5 0 0 0-.706 0l-.708.708Z",
		clipRule: "evenodd"
	}));
}
var at = /*#__PURE__*/ C.forwardRef(it);
at.defaultProps = { isIcon: !0 }, at.displayName = "IconLvMessageError";
function ot(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function st(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? ot(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : ot(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function ct(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = st(st({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-lv-message-warning` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		viewBox: "0 0 25 24",
		stroke: "currentColor"
	}, o), /*#__PURE__*/ C.createElement("path", {
		fill: "#FFCF33",
		fillRule: "evenodd",
		d: "M22.5 12c0 5.523-4.477 10-10 10s-10-4.477-10-10 4.477-10 10-10 10 4.477 10 10Zm-11-4.5A.5.5 0 0 1 12 7h1a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-6ZM12 15a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-1a.5.5 0 0 0-.5-.5h-1Z",
		clipRule: "evenodd"
	}));
}
var lt = /*#__PURE__*/ C.forwardRef(ct);
lt.defaultProps = { isIcon: !0 }, lt.displayName = "IconLvMessageWarning";
function ut(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function dt(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? ut(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : ut(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function ft(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = dt(dt({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-lv-message-success` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		viewBox: "0 0 25 24",
		stroke: "currentColor"
	}, o), /*#__PURE__*/ C.createElement("path", {
		fill: "#2DD196",
		fillRule: "evenodd",
		d: "M12.5 22c5.523 0 10-4.477 10-10s-4.477-10-10-10-10 4.477-10 10 4.477 10 10 10Zm4.854-11.44a.5.5 0 0 0 0-.706l-.708-.708a.5.5 0 0 0-.707 0l-4.439 4.44-2.44-2.44a.5.5 0 0 0-.706 0l-.708.708a.5.5 0 0 0 0 .707l3.5 3.5a.5.5 0 0 0 .708 0l5.5-5.5Z",
		clipRule: "evenodd"
	}));
}
var pt = /*#__PURE__*/ C.forwardRef(ft);
pt.defaultProps = { isIcon: !0 }, pt.displayName = "IconLvMessageSuccess";
function mt(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function ht(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? mt(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : mt(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function gt(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = ht(ht({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-close` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "4",
		viewBox: "0 0 48 48"
	}, o), /*#__PURE__*/ C.createElement("path", { d: "M9.857 9.858 24 24m0 0 14.142 14.142M24 24 38.142 9.858M24 24 9.857 38.142" }));
}
var _t = /*#__PURE__*/ C.forwardRef(gt);
_t.defaultProps = { isIcon: !0 }, _t.displayName = "IconClose";
function vt(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function yt(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? vt(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : vt(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function bt(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = yt(yt({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-loading` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "4",
		viewBox: "0 0 48 48"
	}, o), /*#__PURE__*/ C.createElement("path", { d: "M42 24c0 9.941-8.059 18-18 18S6 33.941 6 24 14.059 6 24 6" }));
}
var xt = /*#__PURE__*/ C.forwardRef(bt);
xt.defaultProps = { isIcon: !0 }, xt.displayName = "IconLoading";
function St(...e) {
	let { length: t } = e, n = [];
	for (let r = 0; r < t; r++) {
		let t = e[r];
		t && (Fe(t) ? n.push(t) : Ne(t) ? n = n.concat(t) : Pe(t) && Object.keys(t).forEach((e) => {
			t[e] && n.push(e);
		}));
	}
	return [...new Set(n)].join(" ");
}
function Ct(e, t) {
	if (e == null) return {};
	for (var n = {}, r = Object.keys(e), i, a = 0; a < r.length; a++) i = r[a], !(t.indexOf(i) >= 0) && (n[i] = e[i]);
	return n;
}
function wt(e, t) {
	if (e == null) return {};
	var n = Ct(e, t), r, i;
	if (Object.getOwnPropertySymbols) {
		var a = Object.getOwnPropertySymbols(e);
		for (i = 0; i < a.length; i++) r = a[i], !(t.indexOf(r) >= 0) && Object.prototype.propertyIsEnumerable.call(e, r) && (n[r] = e[r]);
	}
	return n;
}
var Tt = /* @__PURE__ */ d(((e, t) => {
	(function(n, r) {
		typeof e == "object" && t !== void 0 ? t.exports = r() : typeof define == "function" && define.amd ? define(r) : (n = typeof globalThis < "u" ? globalThis : n || self).dayjs = r();
	})(e, (function() {
		var e = 1e3, t = 6e4, n = 36e5, r = "millisecond", i = "second", a = "minute", o = "hour", s = "day", c = "week", l = "month", u = "quarter", d = "year", f = "date", p = "Invalid Date", m = /^(\d{4})[-/]?(\d{1,2})?[-/]?(\d{0,2})[Tt\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/, h = /\[([^\]]+)]|Y{1,4}|M{1,4}|D{1,2}|d{1,4}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS/g, g = {
			name: "en",
			weekdays: "Sunday_Monday_Tuesday_Wednesday_Thursday_Friday_Saturday".split("_"),
			months: "January_February_March_April_May_June_July_August_September_October_November_December".split("_"),
			ordinal: function(e) {
				var t = [
					"th",
					"st",
					"nd",
					"rd"
				], n = e % 100;
				return "[" + e + (t[(n - 20) % 10] || t[n] || t[0]) + "]";
			}
		}, _ = function(e, t, n) {
			var r = String(e);
			return !r || r.length >= t ? e : "" + Array(t + 1 - r.length).join(n) + e;
		}, v = {
			s: _,
			z: function(e) {
				var t = -e.utcOffset(), n = Math.abs(t), r = Math.floor(n / 60), i = n % 60;
				return (t <= 0 ? "+" : "-") + _(r, 2, "0") + ":" + _(i, 2, "0");
			},
			m: function e(t, n) {
				if (t.date() < n.date()) return -e(n, t);
				var r = 12 * (n.year() - t.year()) + (n.month() - t.month()), i = t.clone().add(r, l), a = n - i < 0, o = t.clone().add(r + (a ? -1 : 1), l);
				return +(-(r + (n - i) / (a ? i - o : o - i)) || 0);
			},
			a: function(e) {
				return e < 0 ? Math.ceil(e) || 0 : Math.floor(e);
			},
			p: function(e) {
				return {
					M: l,
					y: d,
					w: c,
					d: s,
					D: f,
					h: o,
					m: a,
					s: i,
					ms: r,
					Q: u
				}[e] || String(e || "").toLowerCase().replace(/s$/, "");
			},
			u: function(e) {
				return e === void 0;
			}
		}, y = "en", b = {};
		b[y] = g;
		var x = function(e) {
			return e instanceof T;
		}, S = function e(t, n, r) {
			var i;
			if (!t) return y;
			if (typeof t == "string") {
				var a = t.toLowerCase();
				b[a] && (i = a), n && (b[a] = n, i = a);
				var o = t.split("-");
				if (!i && o.length > 1) return e(o[0]);
			} else {
				var s = t.name;
				b[s] = t, i = s;
			}
			return !r && i && (y = i), i || !r && y;
		}, C = function(e, t) {
			if (x(e)) return e.clone();
			var n = typeof t == "object" ? t : {};
			return n.date = e, n.args = arguments, new T(n);
		}, w = v;
		w.l = S, w.i = x, w.w = function(e, t) {
			return C(e, {
				locale: t.$L,
				utc: t.$u,
				x: t.$x,
				$offset: t.$offset
			});
		};
		var T = function() {
			function g(e) {
				this.$L = S(e.locale, null, !0), this.parse(e);
			}
			var _ = g.prototype;
			return _.parse = function(e) {
				this.$d = function(e) {
					var t = e.date, n = e.utc;
					if (t === null) return /* @__PURE__ */ new Date(NaN);
					if (w.u(t)) return /* @__PURE__ */ new Date();
					if (t instanceof Date) return new Date(t);
					if (typeof t == "string" && !/Z$/i.test(t)) {
						var r = t.match(m);
						if (r) {
							var i = r[2] - 1 || 0, a = (r[7] || "0").substring(0, 3);
							return n ? new Date(Date.UTC(r[1], i, r[3] || 1, r[4] || 0, r[5] || 0, r[6] || 0, a)) : new Date(r[1], i, r[3] || 1, r[4] || 0, r[5] || 0, r[6] || 0, a);
						}
					}
					return new Date(t);
				}(e), this.$x = e.x || {}, this.init();
			}, _.init = function() {
				var e = this.$d;
				this.$y = e.getFullYear(), this.$M = e.getMonth(), this.$D = e.getDate(), this.$W = e.getDay(), this.$H = e.getHours(), this.$m = e.getMinutes(), this.$s = e.getSeconds(), this.$ms = e.getMilliseconds();
			}, _.$utils = function() {
				return w;
			}, _.isValid = function() {
				return this.$d.toString() !== p;
			}, _.isSame = function(e, t) {
				var n = C(e);
				return this.startOf(t) <= n && n <= this.endOf(t);
			}, _.isAfter = function(e, t) {
				return C(e) < this.startOf(t);
			}, _.isBefore = function(e, t) {
				return this.endOf(t) < C(e);
			}, _.$g = function(e, t, n) {
				return w.u(e) ? this[t] : this.set(n, e);
			}, _.unix = function() {
				return Math.floor(this.valueOf() / 1e3);
			}, _.valueOf = function() {
				return this.$d.getTime();
			}, _.startOf = function(e, t) {
				var n = this, r = !!w.u(t) || t, u = w.p(e), p = function(e, t) {
					var i = w.w(n.$u ? Date.UTC(n.$y, t, e) : new Date(n.$y, t, e), n);
					return r ? i : i.endOf(s);
				}, m = function(e, t) {
					return w.w(n.toDate()[e].apply(n.toDate("s"), (r ? [
						0,
						0,
						0,
						0
					] : [
						23,
						59,
						59,
						999
					]).slice(t)), n);
				}, h = this.$W, g = this.$M, _ = this.$D, v = "set" + (this.$u ? "UTC" : "");
				switch (u) {
					case d: return r ? p(1, 0) : p(31, 11);
					case l: return r ? p(1, g) : p(0, g + 1);
					case c:
						var y = this.$locale().weekStart || 0, b = (h < y ? h + 7 : h) - y;
						return p(r ? _ - b : _ + (6 - b), g);
					case s:
					case f: return m(v + "Hours", 0);
					case o: return m(v + "Minutes", 1);
					case a: return m(v + "Seconds", 2);
					case i: return m(v + "Milliseconds", 3);
					default: return this.clone();
				}
			}, _.endOf = function(e) {
				return this.startOf(e, !1);
			}, _.$set = function(e, t) {
				var n, c = w.p(e), u = "set" + (this.$u ? "UTC" : ""), p = (n = {}, n[s] = u + "Date", n[f] = u + "Date", n[l] = u + "Month", n[d] = u + "FullYear", n[o] = u + "Hours", n[a] = u + "Minutes", n[i] = u + "Seconds", n[r] = u + "Milliseconds", n)[c], m = c === s ? this.$D + (t - this.$W) : t;
				if (c === l || c === d) {
					var h = this.clone().set(f, 1);
					h.$d[p](m), h.init(), this.$d = h.set(f, Math.min(this.$D, h.daysInMonth())).$d;
				} else p && this.$d[p](m);
				return this.init(), this;
			}, _.set = function(e, t) {
				return this.clone().$set(e, t);
			}, _.get = function(e) {
				return this[w.p(e)]();
			}, _.add = function(r, u) {
				var f, p = this;
				r = Number(r);
				var m = w.p(u), h = function(e) {
					var t = C(p);
					return w.w(t.date(t.date() + Math.round(e * r)), p);
				};
				if (m === l) return this.set(l, this.$M + r);
				if (m === d) return this.set(d, this.$y + r);
				if (m === s) return h(1);
				if (m === c) return h(7);
				var g = (f = {}, f[a] = t, f[o] = n, f[i] = e, f)[m] || 1, _ = this.$d.getTime() + r * g;
				return w.w(_, this);
			}, _.subtract = function(e, t) {
				return this.add(-1 * e, t);
			}, _.format = function(e) {
				var t = this, n = this.$locale();
				if (!this.isValid()) return n.invalidDate || p;
				var r = e || "YYYY-MM-DDTHH:mm:ssZ", i = w.z(this), a = this.$H, o = this.$m, s = this.$M, c = n.weekdays, l = n.months, u = function(e, n, i, a) {
					return e && (e[n] || e(t, r)) || i[n].slice(0, a);
				}, d = function(e) {
					return w.s(a % 12 || 12, e, "0");
				}, f = n.meridiem || function(e, t, n) {
					var r = e < 12 ? "AM" : "PM";
					return n ? r.toLowerCase() : r;
				}, m = {
					YY: String(this.$y).slice(-2),
					YYYY: this.$y,
					M: s + 1,
					MM: w.s(s + 1, 2, "0"),
					MMM: u(n.monthsShort, s, l, 3),
					MMMM: u(l, s),
					D: this.$D,
					DD: w.s(this.$D, 2, "0"),
					d: String(this.$W),
					dd: u(n.weekdaysMin, this.$W, c, 2),
					ddd: u(n.weekdaysShort, this.$W, c, 3),
					dddd: c[this.$W],
					H: String(a),
					HH: w.s(a, 2, "0"),
					h: d(1),
					hh: d(2),
					a: f(a, o, !0),
					A: f(a, o, !1),
					m: String(o),
					mm: w.s(o, 2, "0"),
					s: String(this.$s),
					ss: w.s(this.$s, 2, "0"),
					SSS: w.s(this.$ms, 3, "0"),
					Z: i
				};
				return r.replace(h, (function(e, t) {
					return t || m[e] || i.replace(":", "");
				}));
			}, _.utcOffset = function() {
				return 15 * -Math.round(this.$d.getTimezoneOffset() / 15);
			}, _.diff = function(r, f, p) {
				var m, h = w.p(f), g = C(r), _ = (g.utcOffset() - this.utcOffset()) * t, v = this - g, y = w.m(this, g);
				return y = (m = {}, m[d] = y / 12, m[l] = y, m[u] = y / 3, m[c] = (v - _) / 6048e5, m[s] = (v - _) / 864e5, m[o] = v / n, m[a] = v / t, m[i] = v / e, m)[h] || v, p ? y : w.a(y);
			}, _.daysInMonth = function() {
				return this.endOf(l).$D;
			}, _.$locale = function() {
				return b[this.$L];
			}, _.locale = function(e, t) {
				if (!e) return this.$L;
				var n = this.clone(), r = S(e, t, !0);
				return r && (n.$L = r), n;
			}, _.clone = function() {
				return w.w(this.$d, this);
			}, _.toDate = function() {
				return new Date(this.valueOf());
			}, _.toJSON = function() {
				return this.isValid() ? this.toISOString() : null;
			}, _.toISOString = function() {
				return this.$d.toISOString();
			}, _.toString = function() {
				return this.$d.toUTCString();
			}, g;
		}(), E = T.prototype;
		return C.prototype = E, [
			["$ms", r],
			["$s", i],
			["$m", a],
			["$H", o],
			["$W", s],
			["$M", l],
			["$y", d],
			["$D", f]
		].forEach((function(e) {
			E[e[1]] = function(t) {
				return this.$g(t, e[0], e[1]);
			};
		})), C.extend = function(e, t) {
			return e.$i ||= (e(t, T, C), !0), C;
		}, C.locale = S, C.isDayjs = x, C.unix = function(e) {
			return C(1e3 * e);
		}, C.en = b[y], C.Ls = b, C.p = {}, C;
	}));
}));
(/* @__PURE__ */ d(((e, t) => {
	(function(n, r) {
		typeof e == "object" && t !== void 0 ? t.exports = r(Tt()) : typeof define == "function" && define.amd ? define(["dayjs"], r) : (n = typeof globalThis < "u" ? globalThis : n || self).dayjs_locale_zh_cn = r(n.dayjs);
	})(e, (function(e) {
		function t(e) {
			return e && typeof e == "object" && "default" in e ? e : { default: e };
		}
		var n = t(e), r = {
			name: "zh-cn",
			weekdays: "星期日_星期一_星期二_星期三_星期四_星期五_星期六".split("_"),
			weekdaysShort: "周日_周一_周二_周三_周四_周五_周六".split("_"),
			weekdaysMin: "日_一_二_三_四_五_六".split("_"),
			months: "一月_二月_三月_四月_五月_六月_七月_八月_九月_十月_十一月_十二月".split("_"),
			monthsShort: "1月_2月_3月_4月_5月_6月_7月_8月_9月_10月_11月_12月".split("_"),
			ordinal: function(e, t) {
				return t === "W" ? e + "周" : e + "日";
			},
			weekStart: 1,
			yearStart: 4,
			formats: {
				LT: "HH:mm",
				LTS: "HH:mm:ss",
				L: "YYYY/MM/DD",
				LL: "YYYY年M月D日",
				LLL: "YYYY年M月D日Ah点mm分",
				LLLL: "YYYY年M月D日ddddAh点mm分",
				l: "YYYY/M/D",
				ll: "YYYY年M月D日",
				lll: "YYYY年M月D日 HH:mm",
				llll: "YYYY年M月D日dddd HH:mm"
			},
			relativeTime: {
				future: "%s内",
				past: "%s前",
				s: "几秒",
				m: "1 分钟",
				mm: "%d 分钟",
				h: "1 小时",
				hh: "%d 小时",
				d: "1 天",
				dd: "%d 天",
				M: "1 个月",
				MM: "%d 个月",
				y: "1 年",
				yy: "%d 年"
			},
			meridiem: function(e, t) {
				var n = 100 * e + t;
				return n < 600 ? "凌晨" : n < 900 ? "早上" : n < 1100 ? "上午" : n < 1300 ? "中午" : n < 1800 ? "下午" : "晚上";
			}
		};
		return n.default.locale(r, null, !0), r;
	}));
})))();
var Et = {
	formatYear: "YYYY 年",
	formatMonth: "YYYY 年 MM 月",
	today: "今天",
	view: {
		month: "月",
		year: "年",
		week: "周",
		day: "日"
	},
	month: {
		long: {
			January: "一月",
			February: "二月",
			March: "三月",
			April: "四月",
			May: "五月",
			June: "六月",
			July: "七月",
			August: "八月",
			September: "九月",
			October: "十月",
			November: "十一月",
			December: "十二月"
		},
		short: {
			January: "一月",
			February: "二月",
			March: "三月",
			April: "四月",
			May: "五月",
			June: "六月",
			July: "七月",
			August: "八月",
			September: "九月",
			October: "十月",
			November: "十一月",
			December: "十二月"
		}
	},
	week: {
		long: {
			self: "周",
			monday: "周一",
			tuesday: "周二",
			wednesday: "周三",
			thursday: "周四",
			friday: "周五",
			saturday: "周六",
			sunday: "周日"
		},
		short: {
			self: "周",
			monday: "一",
			tuesday: "二",
			wednesday: "三",
			thursday: "四",
			friday: "五",
			saturday: "六",
			sunday: "日"
		}
	}
}, Dt = {
	locale: "zh-CN",
	dayjsLocale: "zh-cn",
	Calendar: Et,
	DatePicker: {
		Calendar: Et,
		placeholder: {
			date: "请选择日期",
			week: "请选择周",
			month: "请选择月份",
			year: "请选择年份",
			quarter: "请选择季度"
		},
		placeholders: {
			date: ["开始日期", "结束日期"],
			week: ["开始周", "结束周"],
			month: ["开始月份", "结束月份"],
			year: ["开始年份", "结束年份"],
			quarter: ["开始季度", "结束季度"]
		},
		selectTime: "选择时间",
		selectDate: "选择日期",
		today: "今天",
		now: "此刻",
		ok: "确定"
	},
	Drawer: {
		okText: "确定",
		cancelText: "取消"
	},
	Empty: { noData: "暂无数据" },
	Modal: {
		okText: "确定",
		cancelText: "取消"
	},
	Pagination: {
		goto: "前往",
		page: "页",
		countPerPage: "条/页",
		total: "共 {0} 条",
		prev: "上一页",
		next: "下一页",
		currentPage: "第 {0} 页",
		prevSomePages: "向前 {0} 页",
		nextSomePages: "向后 {0} 页",
		pageSize: "页码"
	},
	Popconfirm: {
		okText: "确定",
		cancelText: "取消"
	},
	Table: {
		okText: "确定",
		resetText: "重置",
		sortAscend: "点击升序",
		sortDescend: "点击降序",
		cancelSort: "取消排序"
	},
	TimePicker: {
		ok: "确定",
		placeholder: "请选择时间",
		placeholders: ["开始时间", "结束时间"],
		now: "此刻"
	},
	Progress: {
		success: "完成",
		error: "失败"
	},
	Upload: {
		start: "开始",
		cancel: "取消",
		delete: "删除",
		reupload: "点击重试",
		upload: "点击上传",
		preview: "预览",
		drag: "点击或拖拽文件到此处上传",
		dragHover: "释放文件并开始上传",
		error: "上传失败"
	},
	Typography: {
		copy: "复制",
		copied: "已复制",
		edit: "编辑",
		fold: "折叠",
		unfold: "展开"
	},
	Transfer: { resetText: "重置" },
	ImagePreview: {
		fullScreen: "全屏",
		rotateRight: "向右旋转",
		rotateLeft: "向左旋转",
		zoomIn: "放大",
		zoomOut: "缩小",
		originalSize: "原始尺寸"
	},
	Form: { validateMessages: {
		required: "#{field} 是必填项",
		type: {
			string: "#{field} 不是合法的文本类型",
			number: "#{field} 不是合法的数字类型",
			boolean: "#{field} 不是合法的布尔类型",
			array: "#{field} 不是合法的数组类型",
			object: "#{field} 不是合法的对象类型",
			url: "#{field} 不是合法的 url 地址",
			email: "#{field} 不是合法的邮箱地址",
			ip: "#{field} 不是合法的 IP 地址"
		},
		number: {
			min: "`#{value}` 小于最小值 `#{min}`",
			max: "`#{value}` 大于最大值 `#{max}`",
			equal: "`#{value}` 不等于 `#{equal}`",
			range: "`#{value}` 不在 `#{min} ~ #{max}` 范围内",
			positive: "`#{value}` 不是正数",
			negative: "`#{value}` 不是负数"
		},
		array: {
			length: "`#{field}` 个数不等于 #{length}",
			minLength: "`#{field}` 个数最少为 #{minLength}",
			maxLength: "`#{field}` 个数最多为 #{maxLength}",
			includes: "#{field} 不包含 #{includes}",
			deepEqual: "#{field} 不等于 #{deepEqual}",
			empty: "`#{field}` 不是空数组"
		},
		string: {
			minLength: "字符数最少为 #{minLength}",
			maxLength: "字符数最多为 #{maxLength}",
			length: "字符数必须是 #{length}",
			match: "`#{value}` 不符合模式 #{pattern}",
			uppercase: "`#{value}` 必须全大写",
			lowercase: "`#{value}` 必须全小写"
		},
		object: {
			deepEqual: "`#{field}` 不等于期望值",
			hasKeys: "`#{field}` 不包含必须字段",
			empty: "`#{field}` 不是对象"
		},
		boolean: {
			true: "期望是 `true`",
			false: "期望是 `false`"
		}
	} }
}, O = /* @__PURE__ */ (0, C.forwardRef)((e, t) => {
	let n = (0, C.useContext)(Jt), [r, i] = (0, C.useState)([]);
	function a(e) {
		i((t) => [...t, e]);
	}
	function o(e) {
		i((t) => t.filter((t) => e !== t));
	}
	function s() {
		return n;
	}
	return (0, C.useImperativeHandle)(t, () => ({
		addInstance: a,
		removeInstance: o,
		getContextConfig: s
	})), /* @__PURE__ */ (0, w.jsx)(w.Fragment, { children: C.Children.map(r, (e, t) => /* @__PURE__ */ C.cloneElement(e, { key: t })) });
});
function Ot(e = {}) {
	let { maxCount: t, duration: n = 3e3, prefixCls: r } = e, i = /* @__PURE__ */ (0, C.createRef)(), a = /* @__PURE__ */ (0, w.jsx)(O, { ref: i }), o = {}, s;
	function c(e) {
		let a, c;
		if (i.current) {
			let e = i.current.getContextConfig();
			c = e.rtl, a = e.prefixCls;
		}
		let l = r || a, { position: u } = e;
		Le(e.position) && (u = c ? "topLeft" : "topRight");
		let d = g({ duration: n }, e), f;
		if (o[u]) {
			let { notices: e } = o[u].state;
			e.length >= t ? (f = e[0].id, e.shift(), o[u].add(v(g({}, d), { id: f }))) : f = o[u].add(d);
		} else s = /* @__PURE__ */ (0, w.jsx)(It, {
			ref: (e) => {
				o[u] = e, o[u] && (f = o[u].add(d));
			},
			prefixCls: l,
			rtl: c
		}), i.current.addInstance(s);
		return o[u];
	}
	let l = {};
	return [
		"info",
		"success",
		"warning",
		"error",
		"normal"
	].forEach((e) => {
		l[e] = (t) => c(v(g({}, t), { type: e }));
	}), [l, a];
}
var kt = Ot, At = [
	"info",
	"success",
	"error",
	"warning",
	"normal"
], k = {}, jt, Mt, Nt, Pt, Ft, A = class extends Ke {
	render() {
		let { notices: e } = this.state, { prefixCls: t, rtl: n } = this.props, { position: r } = this.state, i = Le(n) ? Ft : n;
		Le(r) && (r = i ? "topLeft" : "topRight");
		let a = t || Mt, o = a ? `${a}-notification` : "lv-notification", s;
		s = r === "topLeft" || r === "bottomLeft" ? "slideNoticeLeft" : "slideNoticeRight";
		let c = St(`${o}-wrapper`, `${o}-wrapper-${r}`, { [`${o}-wrapper-rtl`]: Ft });
		return /* @__PURE__ */ (0, w.jsx)("div", {
			className: c,
			children: /* @__PURE__ */ (0, w.jsx)(je, {
				component: null,
				children: e.map((e) => /* @__PURE__ */ (0, w.jsx)(Se, {
					timeout: {
						enter: 400,
						exit: 300
					},
					classNames: s,
					onExit: (e) => {
						e.style.height = `${e.scrollHeight}px`;
					},
					onExiting: (e) => {
						e.style.height = 0;
					},
					onExited: (t) => {
						t.style.height = 0, e.onClose && e.onClose();
					},
					children: /* @__PURE__ */ (0, w.jsx)(j, v(g({}, e), {
						onClose: this.remove,
						prefixCls: o,
						iconPrefix: a,
						noticeType: "notification",
						rtl: i
					}))
				}, e.id))
			})
		});
	}
	constructor(...e) {
		super(...e), this.remove = (e) => {
			let t = this.state.notices.find((t) => t.id === e);
			t && this.update(v(g({}, t), { style: v(g({}, t.style), { opacity: 0 }) })), setTimeout(() => {
				super.remove(e);
			}, 200);
		};
	}
};
A.config = (e = {}) => {
	e.maxCount && (jt = e.maxCount), e.prefixCls && (Mt = e.prefixCls), Ie(e.duration) && (Nt = e.duration), e.rtl && (Ft = e.rtl), e.getContainer && e.getContainer() !== Pt && (Pt = e.getContainer(), Object.keys(k).forEach((e) => k[e].clear()), k = {});
}, A.clear = () => {
	Object.keys(k).forEach((e) => {
		k[e].clear();
	});
}, A.remove = (e) => {
	Object.keys(k).forEach((t) => {
		k[t].remove(e);
	});
}, A.addInstance = (e) => {
	let { position: t } = e;
	Le(e.position) && (t = Ft ? "topLeft" : "topRight");
	let n = g({ duration: Nt }, e);
	if (k[t]) {
		let { notices: e } = k[t].state;
		if (e.length >= jt) {
			let r = e[0];
			e.shift(), k[t].add(v(g({}, n), { id: r.id }));
		} else k[t].add(n);
		return k[t];
	}
	let r = document.createElement("div"), i = null;
	(Pt || document.body).appendChild(r), We(/* @__PURE__ */ (0, w.jsx)(A, { ref: (e) => (k[t] = e, k[t].add(n), i = k[t], i) }), r);
}, At.forEach((e) => {
	A[e] = (t) => A.addInstance(v(g({}, t), { type: e }));
}), A.useNotification = kt;
var It = A;
function Lt(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function Rt(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? Lt(Object(n), !0).forEach(function(t) {
			Xe(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : Lt(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
function zt(e, t) {
	var n = (0, C.useContext)(Ze).prefixCls, r = n === void 0 ? "lv" : n, i = e.spin, a = e.className, o = Rt(Rt({
		"aria-hidden": !0,
		focusable: !1,
		ref: t
	}, e), {}, { className: `${a ? a + " " : ""}${r}-icon ${r}-icon-empty-color` });
	return i && (o.className = `${o.className} ${r}-icon-loading`), delete o.spin, delete o.isIcon, /*#__PURE__*/ C.createElement("svg", T({
		fill: "none",
		viewBox: "0 0 48 48",
		stroke: "currentColor"
	}, o), /*#__PURE__*/ C.createElement("rect", {
		width: "35.825",
		height: "29.594",
		x: "11.269",
		y: "12.427",
		fill: "var(--lvv-color-main-02)",
		strokeWidth: "0",
		rx: "2",
		transform: "rotate(7.839 11.27 12.427)"
	}), /*#__PURE__*/ C.createElement("path", {
		fill: "var(--lvv-color-text-secondary)",
		strokeWidth: "0",
		d: "M12.6 15h28.8c.424 0 .831.17 1.131.472.3.302.469.712.469 1.14v25.777c0 .427-.169.837-.469 1.14-.3.301-.707.471-1.131.471H12.6c-.424 0-.831-.17-1.131-.472a1.617 1.617 0 0 1-.469-1.14V16.612c0-.427.169-.837.469-1.14.3-.301.707-.471 1.131-.471Zm27.2 17.722h-5.466a8.043 8.043 0 0 1-2.95 3.52 7.962 7.962 0 0 1-8.768 0 8.043 8.043 0 0 1-2.95-3.52H14.2v8.056h25.6v-8.056Zm0-3.222V18.222H14.2V29.5h8a4.85 4.85 0 0 0 1.406 3.418A4.783 4.783 0 0 0 27 34.333c1.273 0 2.494-.509 3.394-1.415A4.85 4.85 0 0 0 31.8 29.5h8Z"
	}), /*#__PURE__*/ C.createElement("path", {
		stroke: "var(--lvv-color-text-secondary)",
		d: "M40.3 32.722v-.5H34.006l-.13.301a7.544 7.544 0 0 1-2.768 3.301 7.462 7.462 0 0 1-8.216 0 7.544 7.544 0 0 1-2.768-3.3l-.13-.302H13.7v9.056h26.6v-8.556ZM11.823 43.176l-.352.35.352-.35a1.117 1.117 0 0 1-.323-.787V16.61c0-.296.117-.579.323-.787.207-.208.486-.324.777-.324h28.8c.29 0 .57.116.777.324.206.208.323.491.323.787V42.39c0 .296-.117.579-.323.787a1.095 1.095 0 0 1-.777.324H12.6c-.29 0-.57-.116-.777-.324ZM39.8 30h.5V17.722H13.7V30h8.023a5.348 5.348 0 0 0 1.528 3.27A5.283 5.283 0 0 0 27 34.833a5.283 5.283 0 0 0 3.749-1.563A5.348 5.348 0 0 0 32.277 30H39.8Z"
	}), /*#__PURE__*/ C.createElement("path", {
		stroke: "var(--lvv-color-text-secondary)",
		strokeLinecap: "round",
		strokeWidth: "3",
		d: "m12.553 9.796-1.294-4.83M6.617 16.044l-4.83-1.294M20.509 9.617l2.113-4.532"
	}));
}
var Bt = /*#__PURE__*/ C.forwardRef(zt);
Bt.defaultProps = { isIcon: !0 }, Bt.displayName = "IconEmptyColor";
function Vt(e, t) {
	let n = g({}, e);
	return t.forEach((e) => {
		e in n && delete n[e];
	}), n;
}
function Ht(e, t, n) {
	let { _ignorePropsFromGlobal: r } = e, i = (0, C.useMemo)(() => g({}, t, r ? {} : n), [
		t,
		n,
		r
	]);
	return (0, C.useMemo)(() => {
		let t = Vt(e, ["_ignorePropsFromGlobal"]);
		for (let e in i) t[e] === void 0 && (t[e] = i[e]);
		return t;
	}, [e, i]);
}
function Ut(e, t) {
	let { getPrefixCls: n, locale: r, componentConfig: i } = (0, C.useContext)(Jt), a = Ht(e, {}, i?.Empty), { style: o, className: s, description: c, icon: l, imgSrc: u } = a, d = wt(a, [
		"style",
		"className",
		"description",
		"icon",
		"imgSrc"
	]), f = n("empty"), p = St(f, s), { noData: m } = r.Empty, h = typeof c == "string" ? c : "empty";
	return /* @__PURE__ */ (0, w.jsx)("div", v(g({
		ref: t,
		className: p,
		style: o
	}, d), { children: /* @__PURE__ */ (0, w.jsxs)("div", {
		className: `${f}-wrapper`,
		children: [/* @__PURE__ */ (0, w.jsx)("div", {
			className: `${f}-image`,
			children: u ? /* @__PURE__ */ (0, w.jsx)("img", {
				alt: h,
				src: u
			}) : l || /* @__PURE__ */ (0, w.jsx)(Bt, {})
		}), /* @__PURE__ */ (0, w.jsx)("div", {
			className: `${f}-description`,
			children: c || m
		})]
	}) }));
}
var Wt = /* @__PURE__ */ (0, C.forwardRef)(Ut);
Wt.displayName = "Empty";
var Gt = /* @__PURE__ */ (0, C.memo)(Wt);
function Kt(e) {
	return /* @__PURE__ */ (0, w.jsx)(Gt, {});
}
var qt = {
	locale: Dt,
	prefixCls: "lv",
	getPopupContainer: () => document.body,
	size: "default",
	renderEmpty: Kt,
	focusLock: {
		modal: { autoFocus: !0 },
		drawer: { autoFocus: !0 }
	}
}, Jt = /* @__PURE__ */ (0, C.createContext)(g({ getPrefixCls: (e, t) => `${t || "lv"}-${e}` }, qt));
Jt.Consumer;
function Yt(e) {
	let { children: t, className: n, disabled: r, prefix: i, size: a = "default" } = e, o = wt(e, [
		"children",
		"className",
		"disabled",
		"prefix",
		"size"
	]), { getPrefixCls: s } = (0, C.useContext)(Jt), c = s("icon-hover");
	return /* @__PURE__ */ (0, w.jsx)("span", v(g({
		className: St(c, {
			[`${i}-icon-hover`]: i,
			[`${c}-size-${a}`]: a && a !== "default",
			[`${c}-disabled`]: r
		}, n),
		onClick: e.onClick
	}, o), { children: t }));
}
var Xt = class extends C.Component {
	componentDidMount() {
		this.startTimer();
	}
	componentDidUpdate(e) {
		(e.duration !== this.props.duration || this.props.update) && (this.removeTimer(), this.startTimer());
	}
	componentWillUnmount() {
		this.removeTimer();
	}
	render() {
		let { title: e, content: t, showIcon: n, className: r, style: i, type: a, btn: o, icon: s, prefixCls: c, closable: l, noticeType: u, iconPrefix: d, rtl: f } = this.props, p = St(c, `${c}-${a}`, {
			[`${c}-closable`]: l,
			[`${c}-rtl`]: f
		}, r), m = "closable" in this.props ? l : !0, h = n;
		if (a === "normal" && !s && (h = !1), u === "message") return m = l, /* @__PURE__ */ (0, w.jsx)("div", {
			style: { textAlign: "center" },
			onMouseEnter: this.onMouseEnter,
			onMouseLeave: this.onMouseLeave,
			children: /* @__PURE__ */ (0, w.jsxs)("div", {
				className: p,
				style: i,
				role: "alert",
				children: [
					h && this.renderIcon(),
					/* @__PURE__ */ (0, w.jsx)("span", {
						className: `${c}-content`,
						children: t
					}),
					m && /* @__PURE__ */ (0, w.jsx)(Yt, {
						prefix: c,
						className: `${c}-close-btn`,
						onClick: this.onClose,
						children: /* @__PURE__ */ (0, w.jsx)(_t, {})
					})
				]
			})
		});
		if (u === "notification") return /* @__PURE__ */ (0, w.jsx)("div", {
			onMouseEnter: this.onMouseEnter,
			onMouseLeave: this.onMouseLeave,
			children: /* @__PURE__ */ (0, w.jsxs)("div", {
				className: p,
				style: i,
				role: "alert",
				children: [
					h && /* @__PURE__ */ (0, w.jsx)("div", {
						className: `${c}-left`,
						children: this.renderIcon()
					}),
					/* @__PURE__ */ (0, w.jsxs)("div", {
						className: `${c}-right`,
						children: [
							e && /* @__PURE__ */ (0, w.jsx)("div", {
								className: `${c}-title`,
								children: e
							}),
							/* @__PURE__ */ (0, w.jsx)("div", {
								className: `${c}-content`,
								children: t
							}),
							o && /* @__PURE__ */ (0, w.jsx)("div", {
								className: `${c}-btn-wrapper`,
								children: o
							})
						]
					}),
					m && /* @__PURE__ */ (0, w.jsx)(Yt, {
						prefix: c,
						className: `${c}-close-btn`,
						onClick: this.onClose,
						children: /* @__PURE__ */ (0, w.jsx)(Ze.Provider, {
							value: d ? { prefixCls: d } : {},
							children: /* @__PURE__ */ (0, w.jsx)(_t, {})
						})
					})
				]
			})
		});
	}
	constructor(...e) {
		super(...e), this.startTimer = () => {
			let { duration: e, onClose: t, id: n } = this.props;
			e !== 0 && (this.timer = window.setTimeout(() => {
				t && t(n), this.removeTimer();
			}, e));
		}, this.removeTimer = () => {
			this.timer &&= (window.clearTimeout(this.timer), null);
		}, this.onClose = () => {
			this.props.onClose && this.props.onClose(this.props.id);
		}, this.renderIcon = () => {
			let { showIcon: e, icon: t, type: n, prefixCls: r, iconPrefix: i } = this.props, a;
			if (t) a = t;
			else if (e) {
				switch (n) {
					case "info":
						a = /* @__PURE__ */ (0, w.jsx)(tt, {});
						break;
					case "success":
						a = /* @__PURE__ */ (0, w.jsx)(pt, {});
						break;
					case "error":
						a = /* @__PURE__ */ (0, w.jsx)(at, {});
						break;
					case "warning":
						a = /* @__PURE__ */ (0, w.jsx)(lt, {});
						break;
					case "loading": a = /* @__PURE__ */ (0, w.jsx)(xt, {});
				}
				a = /* @__PURE__ */ (0, w.jsx)(Ze.Provider, {
					value: i ? { prefixCls: i } : {},
					children: /* @__PURE__ */ (0, w.jsx)("div", {
						style: { color: n === "loading" ? void 0 : "transparent" },
						children: a
					})
				});
			}
			return /* @__PURE__ */ (0, w.jsx)("span", {
				className: `${r}-icon`,
				children: a
			});
		}, this.onMouseEnter = () => {
			this.removeTimer();
		}, this.onMouseLeave = () => {
			this.startTimer();
		};
	}
};
Xt.defaultProps = {
	type: "info",
	showIcon: !0,
	noticeType: "message",
	duration: 3e3
};
var j = Xt;
function Zt(e = {}) {
	let { maxCount: t, duration: n = 3e3, prefixCls: r } = e, i = /* @__PURE__ */ (0, C.createRef)(), a = /* @__PURE__ */ (0, w.jsx)(O, { ref: i }), o = {}, s;
	function c(e) {
		let a, c;
		if (i.current) {
			let e = i.current.getContextConfig();
			c = e.rtl, a = e.prefixCls;
		}
		let l = r || a, u = g({
			position: "top",
			duration: n
		}, e), { position: d, transitionClassNames: f } = u, p;
		if (o[d]) {
			let { notices: e } = o[d].state;
			e.length >= t ? (p = e[0].id, e.shift(), o[d].add(v(g({}, u), { id: p }))) : p = o[d].add(u);
		} else s = /* @__PURE__ */ (0, w.jsx)(cn, {
			transitionClassNames: f,
			ref: (e) => {
				o[d] = e, o[d] && (p = o[d].add(u));
			},
			prefixCls: l,
			rtl: c
		}), i.current.addInstance(s);
		return () => {
			o[d] && o[d].remove(p);
		};
	}
	let l = {};
	return [
		"info",
		"success",
		"warning",
		"error",
		"normal"
	].forEach((e) => {
		l[e] = (t) => c(v(g({}, Fe(t) ? { content: t } : t), { type: e }));
	}), [l, a];
}
var Qt = Zt, $t = [
	"info",
	"success",
	"error",
	"warning",
	"loading",
	"normal"
], M = {}, en, tn, nn, rn, an;
function on(e) {
	let t = g({
		position: "top",
		duration: nn
	}, e), { position: n, transitionClassNames: r } = t, i, { instance: a, pending: o } = M[n] || {};
	if (a || o) {
		let e = () => {
			let { instance: e } = M[n] || {}, { notices: r } = e.state, a = r.find((e) => e.id === t.id || typeof t.content == "string" && e.content === t.content && e.type === t.type), o = v(g({}, t), { update: a });
			a ? e.add(v(g({}, o), { id: a.id })) : r.length >= en ? (r.shift(), e.add(o)) : i = e.add(o);
		};
		a ? e() : o?.then && o.then(() => {
			e(), M[n].pending = null;
		});
	} else {
		let e = document.createElement("div");
		(rn || document.body).appendChild(e), M[n] = {}, M[n].pending = new Promise((a) => {
			We(/* @__PURE__ */ (0, w.jsx)(sn, {
				transitionClassNames: r,
				ref: (e) => {
					M[n] || (M[n] = {}), M[n].instance = e, i = e.add(t), a(null);
				}
			}), e);
		});
	}
	return () => {
		let { instance: e, pending: t } = M[n] || {};
		if (e || t) {
			if (e) {
				var r, a;
				(a = M[n]) == null || (r = a.instance) == null || r.remove(i);
			} else t?.then && t.then(() => {
				var e, t;
				(t = M[n]) == null || (e = t.instance) == null || e.remove(i), M[n]?.pending && (M[n].pending = null);
			});
		}
	};
}
var sn = class extends Ke {
	render() {
		let { transitionClassNames: e, prefixCls: t, rtl: n } = this.props, { notices: r, position: i } = this.state, a = t || tn, o = Le(n) ? an : n, s = a ? `${a}-message` : "lv-message", c = St(`${s}-wrapper`, `${s}-wrapper-${i}`);
		return /* @__PURE__ */ (0, w.jsx)("div", {
			className: c,
			children: /* @__PURE__ */ (0, w.jsx)(je, {
				component: null,
				children: r.map((t) => /* @__PURE__ */ (0, w.jsx)(Se, {
					timeout: {
						enter: 100,
						exit: 300
					},
					classNames: e || "fadeMessage",
					onExit: (e) => {
						e.style.height = `${e.scrollHeight}px`;
					},
					onExiting: (e) => {
						e.style.height = 0;
					},
					onExited: (e) => {
						e.style.height = 0, t.onClose && t.onClose();
					},
					children: /* @__PURE__ */ (0, w.jsx)(j, v(g({}, t), {
						prefixCls: s,
						iconPrefix: a,
						onClose: this.remove,
						noticeType: "message",
						rtl: o
					}))
				}, t.id))
			})
		});
	}
	constructor(...e) {
		super(...e), this.remove = (e) => {
			let t = this.state.notices.find((t) => t.id === e);
			t && this.update(v(g({}, t), { style: v(g({}, t.style), { opacity: 0 }) })), setTimeout(() => {
				super.remove(e);
			}, 100);
		};
	}
};
sn.config = (e = {}) => {
	e.maxCount && (en = e.maxCount), e.prefixCls && (tn = e.prefixCls), e.duration && (nn = e.duration), e.rtl && (an = e.rtl), e.getContainer && e.getContainer() !== rn && (rn = e.getContainer(), Object.values(M).forEach(({ instance: e }) => e?.clear()), M = {});
}, sn.clear = () => {
	Object.values(M).forEach(({ instance: e }) => {
		e?.clear();
	});
}, sn.addInstance = on, $t.forEach((e) => {
	sn[e] = (t) => on(v(g({}, typeof t == "string" ? { content: t } : t), { type: e }));
}), sn.useMessage = Qt;
var cn = sn, ln = "<svg aria-hidden=\"true\" class=\"export-chevron\" width=\"8\" height=\"8\" viewBox=\"0 0 8 8\" fill=\"none\"><path d=\"M6.314 2.646a.5.5 0 0 1 .707.708L4.354 6.02a.5.5 0 0 1-.707 0L.98 3.354a.5.5 0 1 1 .708-.708L4 4.96l2.313-2.313Z\" fill=\"currentColor\"/></svg>", un = /* @__PURE__ */ new Set([
	"succeeded",
	"failed",
	"cancelled"
]);
function dn(e, t, n) {
	let i = document.querySelector(".export"), a = document.querySelector("#export-panel"), o = a.querySelector("#export-start"), s = a.querySelector("#export-preview"), c = a.querySelector("#export-placeholder"), l = /* @__PURE__ */ new Map(), u, d, f, p, m, h = !1, g = !1, _ = !1, v = 1, y, b = 0, x = -1, S, C = /* @__PURE__ */ new Set();
	function w() {
		return _ || u && !un.has(u.status);
	}
	function T() {
		o.disabled = !g || !!w();
	}
	function E(e = !1) {
		if (!S) return;
		let t = l.get(S);
		t.menu.hidden = !0, t.button.setAttribute("aria-expanded", "false"), e && t.button.focus({ preventScroll: !0 }), S = void 0;
	}
	function ee(e) {
		let t = e.button.getBoundingClientRect(), n = e.menu.getBoundingClientRect();
		e.menu.style.left = `${Math.max(16, Math.min(t.right - n.width, innerWidth - n.width - 16))}px`;
		let r = e.key === "quality" || t.bottom + n.height > innerHeight - 16;
		e.menu.style.top = `${Math.max(8, r ? t.top - n.height : t.bottom)}px`;
	}
	function te(e, t) {
		e.value = t, e.button.querySelector("span").textContent = e.options.find((e) => e[0] === t)[1];
		for (let n of e.menu.children) {
			let e = n.dataset.value === t;
			n.setAttribute("aria-selected", String(e)), n.querySelector(".export-checkmark").textContent = e ? "✓" : "";
		}
		a.querySelector("#export-range").hidden = l.get("pages")?.value !== "custom", a.querySelector("#export-quality-row").hidden = l.get("format")?.value === "pptx", E();
	}
	function ne(e, t, n) {
		let r = a.querySelector(`#export-${e}`);
		r.innerHTML = `<span></span>${ln}`, r.setAttribute("aria-haspopup", "listbox"), r.setAttribute("aria-expanded", "false"), r.setAttribute("aria-controls", `export-${e}-menu`);
		let i = document.createElement("div");
		i.id = `export-${e}-menu`, i.className = "export-select-menu", i.setAttribute("role", "listbox"), i.setAttribute("aria-label", r.getAttribute("aria-label")), i.hidden = !0;
		let o = {
			key: e,
			button: r,
			menu: i,
			options: t,
			value: n
		};
		l.set(e, o);
		for (let [e, n] of t) {
			let t = document.createElement("button");
			t.type = "button", t.setAttribute("role", "option"), t.dataset.value = e, t.innerHTML = "<span class=\"export-checkmark\" aria-hidden=\"true\"></span><span></span>", t.lastElementChild.textContent = n, t.addEventListener("click", () => {
				te(o, e), r.focus({ preventScroll: !0 });
			}), i.append(t);
		}
		document.body.append(i), te(o, n), r.addEventListener("click", () => {
			let t = S !== e;
			E(), t && (S = e, i.hidden = !1, r.setAttribute("aria-expanded", "true"), ee(o));
		}), r.addEventListener("keydown", (t) => {
			["ArrowDown", "ArrowUp"].includes(t.key) && (t.preventDefault(), S !== e && r.click(), i.querySelector("[aria-selected=\"true\"]").focus());
		}), i.addEventListener("keydown", (e) => {
			if (![
				"ArrowDown",
				"ArrowUp",
				"Home",
				"End"
			].includes(e.key)) return;
			e.preventDefault();
			let t = [...i.children], n = t.indexOf(document.activeElement);
			t[e.key === "Home" ? 0 : e.key === "End" ? t.length - 1 : (n + (e.key === "ArrowUp" ? -1 : 1) + t.length) % t.length].focus();
		});
	}
	ne("format", [
		["pptx", "PPTX"],
		["pdf", "PDF"],
		["png", "PNG"]
	], "pptx"), ne("pages", [["all", r("All")], ["custom", r("Custom")]], "all"), ne("quality", [
		["low", r("Low")],
		["medium", r("Medium")],
		["high", r("High")]
	], "medium"), a.querySelector("#export-more").insertAdjacentHTML("beforeend", ln);
	function re(e) {
		!Number.isInteger(e) || e < 1 || (v = e, a.querySelector("#export-from").max = e, a.querySelector("#export-to").max = e, a.querySelector("#export-to").dataset.edited || (a.querySelector("#export-to").value = e));
	}
	async function ie() {
		if (x === b || h) return;
		m?.abort();
		let e = new AbortController();
		m = e;
		let n = b;
		c.textContent = r("Loading preview…");
		try {
			let { result: r, count: i } = await t(e.signal);
			if (e.signal.aborted || h || n !== b) return;
			let a = URL.createObjectURL(r.blob);
			p && URL.revokeObjectURL(p), p = a, s.src = a, s.hidden = !1, c.hidden = !0, x = n, re(i);
		} catch (t) {
			e.signal.aborted || (c.hidden = !1, c.textContent = "Preview unavailable", console.error("Could not render export preview", t));
		}
	}
	function ae() {
		E(), a.hidden = !0, i.setAttribute("aria-expanded", "false");
	}
	function oe() {
		let e = Math.min(99, Math.max(0, Math.floor(u?.progress || 0))), t = cn.loading({
			id: "html-artifact-export-progress",
			content: `${r("Exporting")} ${e}%`,
			duration: 0
		});
		f ||= t;
	}
	async function se() {
		if (f?.(), f = void 0, u.status === "succeeded" && !C.has(u.id)) {
			C.add(u.id);
			try {
				let e = await fetch(u.downloadUrl);
				if (!e.ok) throw Error(`Download failed (${e.status})`);
				let t = await e.blob();
				if (h) return;
				let n = URL.createObjectURL(t), i = document.createElement("a");
				i.href = n, i.download = `${document.querySelector("#filename").textContent}.${u.format === "png" ? "zip" : u.format}`, document.body.append(i), i.click(), i.remove(), setTimeout(() => URL.revokeObjectURL(n), 6e4), cn.success(r("File downloaded")), u.warnings?.length && cn.warning(u.warnings.join(" "));
			} catch (e) {
				cn.error(r("Couldn't download. Try again.")), console.error(e);
			}
		} else u.status === "failed" ? (cn.error(r("Couldn't download. Try again.")), console.error(u.error)) : u.status === "cancelled" && cn.info("Export cancelled");
		T();
	}
	async function ce() {
		try {
			if (u = await e(`exports/${u.id}`), h) return;
			if (un.has(u.status)) {
				await se();
				return;
			}
			oe();
		} catch (e) {
			h || (f?.(), f = void 0, cn.error(r("Couldn't download. Try again.")), console.error(e));
			return;
		}
		h || (d = setTimeout(ce, 700));
	}
	return i.addEventListener("click", () => {
		if (!a.hidden) {
			ae();
			return;
		}
		a.hidden = !1, n?.click("download"), i.setAttribute("aria-expanded", "true"), ie();
	}), a.querySelector("#export-more").addEventListener("click", (e) => {
		E();
		let t = a.querySelector("#export-settings");
		t.hidden = !t.hidden, e.currentTarget.setAttribute("aria-expanded", String(!t.hidden));
	}), a.querySelector("#export-to").addEventListener("input", (e) => {
		e.currentTarget.dataset.edited = "true";
	}), o.addEventListener("click", async () => {
		if (!w()) {
			n?.download(), _ = !0, u = void 0, ae(), T(), oe();
			try {
				let t = Math.max(1, Math.min(v, Number(a.querySelector("#export-from").value) || 1)), n = Math.max(t, Math.min(v, Number(a.querySelector("#export-to").value) || v));
				a.querySelector("#export-from").value = t, a.querySelector("#export-to").value = n, u = await e("export", {
					format: l.get("format").value,
					quality: l.get("quality").value,
					pages: l.get("pages").value === "custom" ? `${t}-${n}` : ""
				}), ce();
			} catch (e) {
				f?.(), f = void 0, cn.error(r("Couldn't download. Try again.")), console.error(e);
			} finally {
				_ = !1, T();
			}
		}
	}), document.addEventListener("pointerdown", (e) => {
		S && l.get(S).menu.contains(e.target) || (!a.contains(e.target) && !i.contains(e.target) ? ae() : S && !l.get(S).button.contains(e.target) && E());
	}), document.addEventListener("keydown", (e) => {
		e.key === "Escape" && (S ? (e.stopImmediatePropagation(), E(!0)) : a.hidden || (ae(), i.focus()));
	}), window.addEventListener("resize", () => {
		S && ee(l.get(S));
	}), a.addEventListener("scroll", () => E()), window.addEventListener("blur", () => {
		document.activeElement?.tagName === "IFRAME" && ae();
	}), window.addEventListener("pagehide", () => {
		h = !0, clearTimeout(d), clearTimeout(y), m?.abort(), p && URL.revokeObjectURL(p), f?.();
	}), {
		setAvailable(e) {
			g = e, i.disabled = !e, T();
		},
		setPageCount: re,
		invalidatePreview() {
			b++, clearTimeout(y), a.hidden || (y = setTimeout(ie, 250));
		}
	};
}
function fn(e, t = "edit") {
	let n = t, r = !1, i = !1, a = !1, o;
	function s(t, n) {
		Promise.resolve().then(() => e(t, n)).catch(() => {});
	}
	function c(e, t = {}) {
		s("ai_design_ppt_action", {
			action: "click",
			section_model: n,
			function_name: e,
			...t
		});
	}
	function l(e = n) {
		r && n === e || (n = e, r = !0, s("ai_design_ppt_action", {
			action: "show",
			section_model: n
		}));
	}
	function u(e) {
		let t = e.action ?? "function_click", n = {
			action: t,
			material_type: e.materialType,
			select_material_cnt: 1
		};
		e.toolName && (t === "function_click" || t === "second_tab_show") && (n.tool_name = e.toolName, n.tool_id = e.toolName), s("material_special_edit", n);
	}
	function d(e, t, r, i = n) {
		let a = r ?? e.type;
		if (!a || e.previousSlideId === null || t === e.slideIndex) return;
		let o = {
			action: "page_turn",
			section_model: i,
			direction: e.slideIndex > t ? "down" : "up",
			page_rank: t + 1
		};
		[
			"click_page",
			"click_cursor",
			"key_up",
			"key_down",
			"key_left",
			"key_right"
		].includes(a) && (o.type = a), s("ai_design_ppt_action", o);
	}
	function f() {
		clearTimeout(o), a && !i && document.visibilityState === "visible" && (o = setTimeout(() => {
			document.visibilityState !== "visible" || i || (i = !0, s("codex_content_response", { action: "show" }));
		}, 1e3));
	}
	function p() {
		a || (a = !0, l("edit"), f());
	}
	function m() {
		clearTimeout(o), document.removeEventListener("visibilitychange", f);
	}
	return document.addEventListener("visibilitychange", f), window.addEventListener("pagehide", m, { once: !0 }), {
		click: c,
		show: l,
		tool: u,
		page: d,
		mounted: p,
		download: () => s("codex_content_response", { action: "click_download" })
	};
}
var N = class extends Error {
	constructor(e, t, n) {
		super(t), this.code = e, this.details = n, this.name = "ArtifactBridgeError";
	}
}, pn = class extends Error {
	constructor(e, t) {
		super(t), this.code = e, this.name = "ArtifactBridgeRemoteError";
	}
}, mn = "@byted-image/ai-design-artifact-sdk/bridge", hn = /* @__PURE__ */ new Set([
	"cancel",
	"disconnect",
	"event",
	"handshake",
	"handshake-ack",
	"request",
	"response"
]);
function gn(e) {
	if (!e || typeof e != "object") return !1;
	let t = e;
	return t.protocol === "@byted-image/ai-design-artifact-sdk/bridge" && t.protocolVersion === 1 && typeof t.channel == "string" && typeof t.id == "string" && typeof t.sourceId == "string" && typeof t.kind == "string" && hn.has(t.kind);
}
var _n = 1e4, vn = 250, yn = 1e4, bn = 0;
function xn() {
	let e = globalThis.crypto;
	return typeof e?.randomUUID == "function" ? e.randomUUID() : (bn += 1, `${Date.now().toString(36)}-${bn.toString(36)}-${Math.random().toString(36).slice(2)}`);
}
function Sn(e, t, n) {
	if (e === void 0) return t;
	if (!Number.isFinite(e) || e <= 0) throw new N("INVALID_OPTIONS", `${n} must be a positive finite number`, { [n]: e });
	return e;
}
function Cn(e) {
	if (!e || e.trim() !== e) throw new N("INVALID_OPTIONS", "Bridge message names must be non-empty and cannot have leading or trailing whitespace", { name: e });
}
function wn(e, t) {
	if (!e || e.trim() !== e) throw new N("INVALID_OPTIONS", `${t} contains an invalid origin`, { [t]: e });
	if (e === "*" || e === "null") return e;
	try {
		let t = new URL(e).origin;
		if (t === "null") throw Error("Opaque origin");
		return t;
	} catch {
		throw new N("INVALID_OPTIONS", `${t} contains an invalid origin`, { [t]: e });
	}
}
function Tn(e, t) {
	let n = typeof t == "string" ? [t] : t ? [...t] : e === "*" ? [] : [e];
	if (n.length === 0) throw new N("INVALID_OPTIONS", "allowedOrigins is required when targetOrigin is \"*\"");
	return new Set(n.map((e) => wn(e, "allowedOrigins")));
}
function En(e) {
	if (e instanceof Error) {
		let t = e;
		return {
			code: typeof t.code == "string" ? t.code : "REQUEST_HANDLER_FAILED",
			message: e.message || "The remote request handler failed"
		};
	}
	return {
		code: "REQUEST_HANDLER_FAILED",
		message: "The remote request handler failed"
	};
}
function Dn(e) {
	return new N("REQUEST_ABORTED", `Bridge request "${e}" was aborted`, { name: e });
}
async function On(e, t, n) {
	if (!t) return e;
	if (t.aborted) throw Dn(n);
	await new Promise((r, i) => {
		let a = () => {
			o(), i(Dn(n));
		}, o = () => t.removeEventListener("abort", a);
		t.addEventListener("abort", a, { once: !0 }), e.then(() => {
			o(), r();
		}, (e) => {
			o(), i(e);
		});
	});
}
var kn = class {
	constructor(e) {
		this.endpointId = xn(), this._handlers = /* @__PURE__ */ new Map(), this._incomingRequests = /* @__PURE__ */ new Map(), this._listeners = /* @__PURE__ */ new Map(), this._pendingRequests = /* @__PURE__ */ new Map(), this._state = "idle", this._messageListener = (e) => this._handleMessage(e);
		let t = typeof window > "u" ? void 0 : window, n = e.selfWindow ?? t;
		if (!n || typeof n.addEventListener != "function") throw new N("INVALID_OPTIONS", "selfWindow must be a browser Window");
		if (!e.targetWindow || typeof e.targetWindow.postMessage != "function") throw new N("INVALID_OPTIONS", "targetWindow must be a browser Window");
		if (!e.targetOrigin) throw new N("INVALID_OPTIONS", "targetOrigin is required");
		let r = e.channel ?? "ai-design-artifact";
		if (!r || r.trim() !== r) throw new N("INVALID_OPTIONS", "channel must be non-empty and cannot have leading or trailing whitespace");
		if (this.channel = r, this._selfWindow = n, this._targetWindow = e.targetWindow, this._targetOrigin = wn(e.targetOrigin, "targetOrigin"), this._targetOrigin === "null") throw new N("INVALID_OPTIONS", "Use targetOrigin \"*\" when sending to an opaque origin");
		this._allowedOrigins = Tn(this._targetOrigin, e.allowedOrigins), this._connectTimeout = Sn(e.connectTimeout, _n, "connectTimeout"), this._handshakeInterval = Sn(e.handshakeInterval, vn, "handshakeInterval"), this._requestTimeout = Sn(e.requestTimeout, yn, "requestTimeout"), this._selfWindow.addEventListener("message", this._messageListener);
	}
	get state() {
		return this._state;
	}
	get peerId() {
		return this._peerId;
	}
	get peerOrigin() {
		return this._peerOrigin;
	}
	get ready() {
		return this.connect();
	}
	withContract() {
		return this;
	}
	connect() {
		if (this._assertNotDestroyed(), this._state === "connected") return Promise.resolve();
		if (this._connectPromise) return this._connectPromise;
		this._state = "connecting", this._handshakeId = xn();
		let e = new Promise((e, t) => {
			this._resolveConnect = e, this._rejectConnect = t;
		});
		return this._connectPromise = e, this._handshakeIntervalId = globalThis.setInterval(() => this._sendHandshake(), this._handshakeInterval), this._handshakeTimeoutId = globalThis.setTimeout(() => {
			this._failConnection(new N("CONNECT_TIMEOUT", `Bridge handshake timed out after ${this._connectTimeout}ms`, {
				channel: this.channel,
				timeout: this._connectTimeout
			}));
		}, this._connectTimeout), this._sendHandshake(), e;
	}
	async send(e, t) {
		Cn(e), await this.connect(), this._post({
			kind: "event",
			name: e,
			payload: t
		});
	}
	on(e, t) {
		this._assertNotDestroyed(), Cn(e);
		let n = this._listeners.get(e) ?? /* @__PURE__ */ new Set();
		return n.add(t), this._listeners.set(e, n), () => this.off(e, t);
	}
	once(e, t) {
		let n = this.on(e, (e, r) => {
			n(), t(e, r);
		});
		return n;
	}
	off(e, t) {
		let n = this._listeners.get(e);
		n?.delete(t), n?.size === 0 && this._listeners.delete(e);
	}
	handle(e, t) {
		if (this._assertNotDestroyed(), Cn(e), this._handlers.has(e)) throw new N("HANDLER_CONFLICT", `A request handler is already registered for "${e}"`, { name: e });
		return this._handlers.set(e, t), () => {
			this._handlers.get(e) === t && this._handlers.delete(e);
		};
	}
	async request(e, t, n = {}) {
		if (Cn(e), n.signal?.aborted) throw Dn(e);
		let r = Sn(n.timeout, this._requestTimeout, "timeout");
		if (await On(this.connect(), n.signal, e), this._assertNotDestroyed(), n.signal?.aborted) throw Dn(e);
		let i = xn();
		return new Promise((a, o) => {
			let s = {
				name: e,
				reject: o,
				resolve: (e) => a(e),
				timeoutId: globalThis.setTimeout(() => {
					let t = this._takePendingRequest(i);
					t && (this._safePost({
						kind: "cancel",
						replyTo: i
					}), t.reject(new N("REQUEST_TIMEOUT", `Bridge request "${e}" timed out after ${r}ms`, {
						name: e,
						timeout: r
					})));
				}, r)
			};
			if (n.signal) {
				let t = () => {
					let t = this._takePendingRequest(i);
					t && (this._safePost({
						kind: "cancel",
						replyTo: i
					}), t.reject(Dn(e)));
				};
				s.abortListener = t, s.abortSignal = n.signal, n.signal.addEventListener("abort", t, { once: !0 });
			}
			this._pendingRequests.set(i, s);
			try {
				this._post({
					id: i,
					kind: "request",
					name: e,
					payload: t
				}, n.transfer);
			} catch (e) {
				this._takePendingRequest(i)?.reject(e);
			}
		});
	}
	destroy(e = "Bridge destroyed") {
		if (this._state === "destroyed") return;
		this._state === "connected" && this._safePost({
			kind: "disconnect",
			payload: e
		});
		let t = new N("BRIDGE_DESTROYED", e);
		this._clearHandshakeTimers(), this._rejectConnect?.(t), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._rejectPendingRequests(t), this._abortIncomingRequests(), this._selfWindow.removeEventListener("message", this._messageListener), this._listeners.clear(), this._handlers.clear(), this._peerId = void 0, this._peerOrigin = void 0, this._state = "destroyed";
	}
	_assertNotDestroyed() {
		if (this._state === "destroyed") throw new N("BRIDGE_DESTROYED", "The bridge has been destroyed");
	}
	_sendHandshake() {
		if (this._state === "connecting" && this._handshakeId) try {
			this._post({
				id: this._handshakeId,
				kind: "handshake",
				targetId: void 0
			});
		} catch (e) {
			this._failConnection(e);
		}
	}
	_failConnection(e) {
		if (this._state !== "connecting") return;
		let t = this._rejectConnect;
		this._clearHandshakeTimers(), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._state = "idle", t?.(e);
	}
	_markConnected(e, t) {
		this._peerId && this._peerId !== e && (this._rejectPendingRequests(new N("PEER_DISCONNECTED", "The bridge peer was replaced")), this._abortIncomingRequests());
		let n = this._resolveConnect;
		this._peerId = e, this._peerOrigin = t, this._clearHandshakeTimers(), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._state = "connected", n?.();
	}
	_clearHandshakeTimers() {
		this._handshakeIntervalId !== void 0 && (globalThis.clearInterval(this._handshakeIntervalId), this._handshakeIntervalId = void 0), this._handshakeTimeoutId !== void 0 && (globalThis.clearTimeout(this._handshakeTimeoutId), this._handshakeTimeoutId = void 0);
	}
	_handleMessage(e) {
		if (this._state === "destroyed" || e.source !== this._targetWindow || !this._isAllowedOrigin(e.origin) || !gn(e.data) || e.data.channel !== this.channel) return;
		let t = e.data;
		if (!(t.targetId && t.targetId !== this.endpointId)) {
			if (t.kind !== "handshake") {
				if (t.targetId !== this.endpointId) return;
				if (t.kind === "handshake-ack") {
					if (this._peerId && t.sourceId !== this._peerId) return;
				} else if (!this._peerId || t.sourceId !== this._peerId) return;
			}
			switch (t.kind) {
				case "handshake":
					this._markConnected(t.sourceId, e.origin), this._safePost({
						kind: "handshake-ack",
						replyTo: t.id,
						targetId: t.sourceId
					});
					break;
				case "handshake-ack":
					t.replyTo === this._handshakeId && this._markConnected(t.sourceId, e.origin);
					break;
				case "event":
					this._handleEvent(t, e.origin);
					break;
				case "request":
					this._handleRequest(t, e.origin);
					break;
				case "response":
					this._handleResponse(t);
					break;
				case "cancel":
					this._handleCancel(t);
					break;
				case "disconnect": this._handleDisconnect(t);
			}
		}
	}
	_isAllowedOrigin(e) {
		return this._allowedOrigins.has("*") || this._allowedOrigins.has(e);
	}
	_handleEvent(e, t) {
		if (!e.name) return;
		let n = {
			origin: t,
			peerId: e.sourceId
		};
		for (let t of Array.from(this._listeners.get(e.name) ?? [])) try {
			t(e.payload, n);
		} catch (e) {
			globalThis.setTimeout(() => {
				throw e;
			});
		}
	}
	async _handleRequest(e, t) {
		if (!e.name || this._incomingRequests.has(e.id)) return;
		let n = this._handlers.get(e.name);
		if (!n) {
			this._safePost({
				error: {
					code: "HANDLER_NOT_FOUND",
					message: `No request handler is registered for "${e.name}"`
				},
				kind: "response",
				ok: !1,
				replyTo: e.id
			});
			return;
		}
		let r = new AbortController();
		this._incomingRequests.set(e.id, r);
		let i = {
			origin: t,
			peerId: e.sourceId,
			signal: r.signal
		};
		try {
			let t = await n(e.payload, i);
			!r.signal.aborted && this._state !== "destroyed" && this._post({
				kind: "response",
				ok: !0,
				payload: t,
				replyTo: e.id
			});
		} catch (t) {
			!r.signal.aborted && this._state !== "destroyed" && this._safePost({
				error: En(t),
				kind: "response",
				ok: !1,
				replyTo: e.id
			});
		} finally {
			this._incomingRequests.delete(e.id);
		}
	}
	_handleResponse(e) {
		if (!e.replyTo) return;
		let t = this._takePendingRequest(e.replyTo);
		if (t) {
			if (e.ok) {
				t.resolve(e.payload);
				return;
			}
			t.reject(new pn(e.error?.code ?? "REMOTE_ERROR", e.error?.message ?? `Remote request "${t.name}" failed`));
		}
	}
	_handleCancel(e) {
		e.replyTo && (this._incomingRequests.get(e.replyTo)?.abort(), this._incomingRequests.delete(e.replyTo));
	}
	_handleDisconnect(e) {
		let t = new N("PEER_DISCONNECTED", typeof e.payload == "string" ? e.payload : "The bridge peer disconnected");
		this._rejectPendingRequests(t), this._abortIncomingRequests(), this._peerId = void 0, this._peerOrigin = void 0, this._state = "idle";
	}
	_takePendingRequest(e) {
		let t = this._pendingRequests.get(e);
		if (t) return this._pendingRequests.delete(e), globalThis.clearTimeout(t.timeoutId), t.abortListener && t.abortSignal && t.abortSignal.removeEventListener("abort", t.abortListener), t;
	}
	_rejectPendingRequests(e) {
		for (let t of this._pendingRequests.keys()) this._takePendingRequest(t)?.reject(e);
	}
	_abortIncomingRequests() {
		for (let e of this._incomingRequests.values()) e.abort();
		this._incomingRequests.clear();
	}
	_post(e, t = []) {
		let n = e.targetId ?? this._peerId;
		if (e.kind !== "handshake" && !n) throw new N("PEER_DISCONNECTED", "The bridge peer is not connected");
		let r = {
			channel: this.channel,
			id: e.id ?? xn(),
			kind: e.kind,
			protocol: mn,
			protocolVersion: 1,
			sourceId: this.endpointId,
			targetId: n,
			...e.error ? { error: e.error } : {},
			...e.name ? { name: e.name } : {},
			...e.ok === void 0 ? {} : { ok: e.ok },
			..."payload" in e ? { payload: e.payload } : {},
			...e.replyTo ? { replyTo: e.replyTo } : {}
		};
		try {
			this._targetWindow.postMessage(r, this._targetOrigin, [...t]);
		} catch (e) {
			throw new N("SEND_FAILED", "Failed to send bridge message", {
				cause: e instanceof Error ? e.message : String(e),
				kind: r.kind
			});
		}
	}
	_safePost(e) {
		try {
			this._post(e);
		} catch {}
	}
};
function An(e, t = {}) {
	let n = e.contentWindow;
	if (!n) throw new N("INVALID_OPTIONS", "The iframe must be attached before creating its bridge");
	let r = t.selfWindow ?? e.ownerDocument.defaultView ?? void 0, i = t.targetOrigin ?? jn(e);
	return new kn({
		...t,
		selfWindow: r,
		targetOrigin: i,
		targetWindow: n
	});
}
function jn(e) {
	let t = e.getAttribute("src"), n = e.ownerDocument.baseURI, r = new URL(t || "about:blank", n);
	if (r.protocol === "about:") return new URL(n).origin;
	if (r.origin === "null") throw new N("INVALID_OPTIONS", "targetOrigin must be provided for an iframe with an opaque origin");
	return r.origin;
}
var Mn = {
	COMMENT_CHANGED: "editor:comment-changed",
	HISTORY_STATE_CHANGED: "editor:history-state-changed",
	LUI_EXPANDED: "editor:lui-expanded",
	READY: "editor:ready",
	TOOL_ACTION: "editor:tool-action"
}, Nn = {
	CANCEL_IMAGE_REPLACEMENT: "editor:cancel-image-replacement",
	ENABLE: "editor:enable",
	ENABLE_SELECTION: "editor:enable-selection",
	DISABLE: "editor:disable",
	REDO: "editor:redo",
	UNDO: "editor:undo"
}, Pn = {
	GET_FONT_CATALOG: "editor:get-font-catalog",
	RESOLVE_FONT_FACES: "editor:resolve-font-faces"
}, Fn = {
	LIST_IMAGE_REPLACEMENT_SOURCES: "editor:list-image-replacement-sources",
	LIST_CANVAS_IMAGES: "editor:list-canvas-images",
	RESOLVE_CANVAS_IMAGE_PREVIEW: "editor:resolve-canvas-image-preview",
	RESOLVE_CANVAS_IMAGE_REPLACEMENT: "editor:resolve-canvas-image-replacement",
	SELECT_IMAGE_REPLACEMENT: "editor:select-image-replacement",
	SUBMIT_COMMENT: "editor:submit-comment",
	REQUEST_ANNOTATION: "editor:request-annotation"
}, In = {
	ACTIVE_SLIDE_CHANGED: "ppt:active-slide-changed",
	EDIT_SELECTION_REQUESTED: "ppt:edit-selection-requested",
	END_SCREEN_CHANGED: "ppt:end-screen-changed",
	EXIT_REQUESTED: "ppt:exit-requested",
	PRESENTATION_READY: "ppt:presentation-ready",
	SIDEBAR_COLLAPSED_CHANGED: "ppt:sidebar-collapsed-changed",
	VIEW_MODE_CHANGED: "ppt:view-mode-changed"
}, P = {
	FINISH_ANIMATIONS: "ppt:finish-animations",
	GET_DOCUMENT_HTML: "ppt:get-document-html",
	HYDRATE_DOCUMENT: "ppt:hydrate-document",
	NAVIGATE_SLIDE: "ppt:navigate-slide",
	REPLAY_ANIMATIONS: "ppt:replay-animations",
	SELECT_SLIDE: "ppt:select-slide",
	SET_END_SCREEN: "ppt:set-end-screen",
	SET_READ_ONLY: "ppt:set-read-only",
	SET_VIEW_MODE: "ppt:set-view-mode"
}, Ln = {
	CONTENT_RENDERED: "runtime:content-rendered",
	DOCUMENT_CHANGED: "runtime:document-changed",
	HOST_CLOSE_REQUESTED: "runtime:host-close-requested"
};
Ln.CONTENT_RENDERED;
var Rn = {
	EXECUTE_JAVASCRIPT: "runtime:execute-javascript",
	GET_RENDER_MANIFEST: "runtime:get-render-manifest",
	RENDER_UNIT: "runtime:render-unit"
}, zn = location.hash.slice(1), Bn = document.querySelector("#artifact"), Vn = m(Bn), Hn = document.querySelector("#status"), Un = document.querySelector("#blocking"), Wn = document.querySelector("#reload"), Gn = document.querySelector("#undo"), Kn = document.querySelector("#redo"), qn = document.querySelector(".present-main"), Jn = document.querySelector(".present-toggle"), Yn = document.querySelector("#present-menu"), Xn = document.querySelector("#presentation-previous"), Zn = document.querySelector("#presentation-next"), Qn = document.querySelector("#presentation-restart"), $n = document.querySelector("#presentation-fullscreen"), er = crypto.randomUUID(), tr = fn((e, t) => Ur("tracking-event", {
	event_name: e,
	params: t
})), nr, rr, ir, F, ar, or = !1, I = !1, sr = !1, cr = !1, lr = !1, ur, dr, fr, pr = !1, mr = Promise.resolve(), hr = 0, gr = !1, _r = !1, vr = !1, yr = {
	canUndo: !1,
	canRedo: !1
}, L = "idle", br = !1, xr = Promise.resolve(), Sr, Cr, wr, Tr, Er = !1, Dr = !1, Or, kr, Ar = 0, jr = 0, Mr = !1, R, Nr = !1, Pr;
function Fr() {
	R && L === "playing" && R.channel.postMessage({
		from: "audience",
		kind: "state",
		state: {
			activeSlideId: Or,
			slideIndex: Ar,
			slideCount: jr,
			isEndScreen: Mr,
			sequence: ++R.sequence
		}
	});
}
function Ir() {
	if (!R) return;
	let e = R;
	R = void 0, clearTimeout(e.timeout), clearInterval(e.heartbeat), e.channel.postMessage({
		from: "audience",
		kind: "closed"
	}), e.channel.close(), e.popup.close();
}
function Lr() {
	Fr();
	let e = L === "playing" && br;
	Xn.disabled = !e || Ar === 0 && !Mr, Zn.disabled = Qn.disabled = !e, document.querySelector("#presentation-counter").textContent = jr ? `${Math.min(Ar + 1, jr)} / ${jr}` : "0 / 0";
	let t = document.fullscreenElement ? r("Exit fullscreen") : r("Enter fullscreen");
	for (let e of $n.querySelectorAll("svg")) e.toggleAttribute("hidden", e.hasAttribute("data-exit-icon") !== !!document.fullscreenElement);
	$n.setAttribute("aria-label", t), $n.querySelector("span").textContent = t, document.fullscreenEnabled || ($n.disabled = !0, $n.title = "Fullscreen is unavailable in this host");
}
function Rr() {
	return document.fullscreenElement || !document.fullscreenEnabled ? Promise.resolve(!!document.fullscreenElement) : document.documentElement.requestFullscreen().then(() => (Dr = !0, !0)).catch(() => ($n.disabled = !1, $n.title = "Fullscreen was declined. Click to try again.", !1));
}
function zr(e = "present") {
	if (!(!sr || I || cr || lr || vr || _r || L !== "idle")) {
		e && tr.click(e), L = "entering", Er = gr, br = !1, Mr = !1, Yn.hidden = !0, Jn.setAttribute("aria-expanded", "false"), document.body.dataset.presentation = "true", Vn(), clearTimeout(dr), Wr("Starting presentation…"), Cr = Rr(), Tr = setTimeout(() => {
			L !== "idle" && !br && (B("The presentation did not become ready. Try again.", !0), z());
		}, 15e3), xr = (async () => {
			try {
				if (await F.request(Nn.CANCEL_IMAGE_REPLACEMENT), await F.request(P.SET_VIEW_MODE, { mode: "fullscreen" }), !await qr()) throw Error(Hn.textContent || "Save the current edits successfully before presenting.");
				if (L !== "entering" || I || cr || (L = "playing", br && Wr(""), await F.request(P.REPLAY_ANIMATIONS), L !== "playing")) return;
				Bn.focus({ preventScroll: !0 });
				let e = () => {
					let e = /* @__PURE__ */ new Date(), t = document.querySelector("#presentation-clock");
					t.textContent = e.toLocaleTimeString([], {
						hour: "2-digit",
						minute: "2-digit",
						hour12: !1
					}), t.dateTime = e.toISOString();
				};
				e(), wr = setInterval(e, 1e3), Vn(2500), Lr();
			} catch (e) {
				B(`Could not start presentation: ${e.message}`, !0), z();
			}
		})();
		for (let e of document.querySelectorAll(".presentation-top, .presentation-bottom")) e.hidden = !1;
		return xr;
	}
}
async function Br() {
	if (!sr || I || cr || _r || lr || ["entering", "exiting"].includes(L)) return;
	if (R && !R.popup.closed) {
		R.popup.focus();
		return;
	}
	Ir();
	let e = !!document.fullscreenElement;
	Nr = e;
	let n = window.screen, r = ["popup=yes"];
	for (let [e, t, i] of [
		[
			"left",
			n?.availLeft,
			0
		],
		[
			"top",
			n?.availTop,
			0
		],
		[
			"width",
			n?.availWidth,
			1440
		],
		[
			"height",
			n?.availHeight,
			900
		]
	]) {
		let n = typeof t == "number" && Number.isFinite(t) && (e === "left" || e === "top" || t > 0);
		r.push(`${e}=${Math.round(n ? t : i)}`);
	}
	let i = window.open("about:blank", "_blank", r.join(","));
	if (!i) {
		Nr = !1, B("Unable to open presenter view. Please allow pop-ups and try again.", !0);
		return;
	}
	tr.click("enter_presenter_view");
	let a = e ? (async () => {
		document.fullscreenElement && await document.exitFullscreen().catch(() => {}), L === "playing" && await Rr();
	})() : Promise.resolve(), o = L === "idle" ? zr(null) : xr;
	_r = !0, Yn.hidden = !0, Jn.setAttribute("aria-expanded", "false"), Gr();
	try {
		if (await o, L !== "playing") throw Error("The slideshow could not start.");
		let e = await Ur("presentation", {
			revision: ar,
			activeSlideId: Or,
			locale: t()
		});
		if (L !== "playing" || i.closed) throw Error("Presentation cancelled.");
		let n = new URL(e.url);
		n.searchParams.set("role", "speaker"), document.documentElement.hasAttribute("data-codex-browser") && n.searchParams.set("host", "codex");
		let r = new BroadcastChannel(`capcut-presentation:${n.searchParams.get("session")}:${n.hash.slice(1)}`), a = {
			popup: i,
			channel: r,
			sequence: 0,
			commands: Promise.resolve(),
			seen: /* @__PURE__ */ new Set()
		};
		R = a, r.onmessage = ({ data: e }) => {
			R === a && e?.from === "speaker" && (e.kind === "state-request" ? (clearTimeout(a.timeout), B(""), Fr()) : e.kind === "closed" ? z() : e.kind === "command" && !a.seen.has(e.id) && (a.seen.add(e.id), a.seen.size > 100 && a.seen.delete(a.seen.values().next().value), a.commands = a.commands.then(async () => {
				if (R === a && L === "playing") {
					Pr = { type: [
						"next",
						"previous",
						"select"
					].includes(e.action) ? e.data?.type ?? "click_cursor" : void 0 };
					try {
						[
							"next",
							"previous",
							"restart"
						].includes(e.action) ? await Vr(e.action, Pr.type) : e.action === "select" ? (await F.request(P.SET_END_SCREEN, { isEndScreen: !1 }), await F.request(P.SELECT_SLIDE, { slideId: e.data.slideId })) : e.action === "end" && await F.request(P.SET_END_SCREEN, { isEndScreen: e.data.isEndScreen }), Fr();
					} finally {
						Pr = void 0;
					}
				}
			}).catch((e) => B(`Could not synchronize presenter view: ${e.message}`, !0))));
		}, a.timeout = setTimeout(() => {
			z().then(() => B("Presenter view did not connect. Check whether the browser opened the new window.", !0));
		}, 1e4), a.heartbeat = setInterval(() => {
			i.closed ? z() : Fr();
		}, 1e3), i.location.replace(n.href);
	} catch (e) {
		i?.close(), Ir(), z(), B(`Could not open presentation: ${e.message}`, !0);
	} finally {
		await a, Nr = !1, _r = !1, Gr();
	}
}
function z() {
	return L === "idle" ? Promise.resolve() : Sr || (L = "exiting", Ir(), clearInterval(wr), clearTimeout(Tr), Lr(), Sr = (async () => {
		try {
			await xr, await F.request(P.SET_VIEW_MODE, { mode: "preview" }), Er && !I && !cr && await F.request(Nn.ENABLE);
		} catch (e) {
			B(`Could not restore the editor: ${e.message}`, !0);
		} finally {
			await Cr, Dr && document.fullscreenElement && await document.exitFullscreen().catch(() => {}), Dr = !1, L = "idle", tr.show("edit"), Sr = void 0, delete document.body.dataset.presentation, delete document.body.dataset.presentationControls;
			for (let e of document.querySelectorAll(".presentation-top, .presentation-bottom")) e.hidden = !0;
			I || Wr(""), Gr(), qn.focus({ preventScroll: !0 });
		}
	})(), Sr);
}
async function Vr(e, t = "click_cursor") {
	if (L === "playing" && br) try {
		if (e === "restart") {
			Pr || tr.click("start_from_scratch");
			let e = (await F.request(Rn.GET_RENDER_MANIFEST)).units.reduce((e, t) => !e || t.index < e.index ? t : e, void 0);
			if (!e) throw Error("No presentation slides are available.");
			await F.request(P.SET_END_SCREEN, { isEndScreen: !1 }), await F.request(P.SELECT_SLIDE, { slideId: e.id }), await F.request(P.REPLAY_ANIMATIONS);
		} else await F.request(P.NAVIGATE_SLIDE, {
			direction: e,
			type: t
		});
		Bn.focus({ preventScroll: !0 });
	} catch (e) {
		B(`Could not control presentation: ${e.message}`, !0), z();
	}
}
async function Hr(e) {
	let t = await F.request(Rn.GET_RENDER_MANIFEST, void 0, { signal: e }), n = t.units.reduce((e, t) => !e || t.index < e.index ? t : e, void 0);
	if (!n || t.artifactFormat !== "ppt") throw Error("No presentation cover is available.");
	return {
		result: await F.request(Rn.RENDER_UNIT, {
			animation: "settled",
			expectedRevision: t.revision,
			output: {
				backgroundColor: "#fff",
				format: "png",
				maxPixels: 16e6,
				maxWidth: 2048,
				pixelRatio: 2
			},
			scope: n.defaultScope,
			unitId: n.id
		}, {
			signal: e,
			timeout: 1e4
		}),
		count: t.units.length
	};
}
function B(e, t = !1) {
	Hn.textContent = t ? e : "", Hn.hidden = !t, Hn.dataset.error = String(t);
}
async function Ur(e, t) {
	let n = await fetch(`/api/${e}`, {
		method: t === void 0 ? "GET" : "POST",
		headers: {
			Authorization: `Bearer ${zn}`,
			...t === void 0 ? {} : { "Content-Type": "application/json" }
		},
		body: t === void 0 ? void 0 : JSON.stringify({
			...t,
			editorId: er
		})
	}), r = await n.json();
	if (!n.ok) throw Error(r.error);
	return r;
}
function Wr(e) {
	Un.textContent = e, Un.hidden = !e, Gr();
}
function Gr(e = yr) {
	yr = e;
	let t = !sr || I || cr || vr || lr || L !== "idle" || !!ir;
	qn.disabled = Jn.disabled = t || _r, nr?.setAvailable(!t), Gn.disabled = t || !e.canUndo, Kn.disabled = t || !e.canRedo;
}
async function Kr(e) {
	if (!(!sr || I || cr || vr || L !== "idle")) {
		vr = !0, Gr(), clearTimeout(dr);
		try {
			if (await mr, I || cr) return;
			Gr(await F.request(e)), clearTimeout(dr), await qr();
		} catch (e) {
			B(`Could not restore edit history: ${e.message}`, !0);
		} finally {
			vr = !1, Gr();
		}
	}
}
function qr() {
	return mr = mr.then(async () => {
		if (!sr || I || cr) return;
		B(r("Saving…"));
		let e = hr, { html: t } = await F.request(P.GET_DOCUMENT_HTML);
		return ar = (await Ur("save", {
			html: t,
			revision: ar
		})).revision, hr === e && (or = !1), B(or ? "Unsaved changes" : r("Saved locally")), t;
	}).catch((e) => {
		e.message.includes("VERSION_CONFLICT") && (cr = !0, Wn.hidden = !1, Gr()), B(`Could not save: ${e.message}`, !0);
	}), mr;
}
async function Jr() {
	await z();
	let e = await Ur("document"), t = gr;
	lr = !0;
	try {
		await F.request(P.HYDRATE_DOCUMENT, {
			html: e.html,
			mode: "preview",
			preserveActiveSlide: !0,
			replayAnimations: !1
		}), t && await F.request(Nn.ENABLE), ar = e.revision, or = !1, cr = !1, Gr(), Wn.hidden = !0, B("Loaded the latest file");
	} finally {
		lr = !1;
	}
}
async function Yr(e) {
	ur = e, I = !0, await z(), clearTimeout(dr), Wr("Codex is editing. The presentation will refresh when ready.");
	try {
		await mr;
		let { html: t } = await F.request(P.GET_DOCUMENT_HTML);
		await Ur("prepared", {
			prepareId: e,
			html: t,
			revision: ar
		}), or = !1;
	} catch (t) {
		throw await Ur("prepare-failed", { prepareId: e }).catch(() => {}), I = !1, ur = void 0, cr = !0, Wn.hidden = !1, Wr(""), t;
	}
}
async function Xr(e) {
	ir = e, clearTimeout(dr), Wr("Preparing export…");
	try {
		if (await mr, cr || I || !sr) throw Error("Resolve the current save conflict before exporting.");
		await F.request(Nn.CANCEL_IMAGE_REPLACEMENT);
		let { html: t } = await F.request(P.GET_DOCUMENT_HTML);
		ar = (await Ur("export-ready", {
			id: e,
			html: t,
			revision: ar
		})).revision, or = !1;
	} catch (t) {
		await Ur("export-failed", {
			id: e,
			error: t.message
		}).catch(() => {}), B(`Could not export: ${t.message}`, !0);
	} finally {
		ir = void 0, Wr("");
	}
}
async function Zr() {
	if (!pr) try {
		await Ur("heartbeat", { id: er });
		let e = await Ur("state"), t = !e.flushEditorId || e.flushEditorId === er;
		e.exportRequestId && t && !ir ? await Xr(e.exportRequestId) : e.prepareId && t && e.prepareId !== ur ? await Yr(e.prepareId) : !e.prepareId && !e.locked && I ? (await Jr(), I = !1, ur = void 0, Wr("")) : !I && e.revision !== ar && (await mr, e.revision !== ar && (or || cr || gr ? (cr = !0, await z(), Wn.hidden = !1, Gr(), B("The file changed outside the editor. Your edits are preserved. Resolve the conflict before saving.", !0)) : await Jr()));
	} catch (e) {
		B(e.message, !0);
	} finally {
		pr || (fr = setTimeout(Zr, 700));
	}
}
function Qr(e) {
	let t = "", n = new Uint8Array(e);
	for (let e = 0; e < n.length; e += 8192) t += String.fromCharCode(...n.subarray(e, e + 8192));
	return btoa(t);
}
async function $r(e) {
	let t = document.oai?.annotation;
	if (typeof t?.request != "function") return B("Open this editor in the Codex browser to use annotations.", !0), { accepted: !1 };
	try {
		let n = await Ur("annotation-context", {
			code_path: e.code_path,
			surface_id: e.surface_id,
			page_index: Ar + 1,
			page_code_path: kr
		}), r = Bn.getBoundingClientRect(), i = r.width / e.viewport.width, a = r.height / e.viewport.height, o = Math.max(0, r.left, r.left + e.rect.left * i), s = Math.max(0, r.top, r.top + e.rect.top * a), c = Math.min(innerWidth, r.right, r.left + e.rect.right * i), l = Math.min(innerHeight, r.bottom, r.top + e.rect.bottom * a);
		if (c <= o || l <= s) throw Error("The selected element is outside the editor viewport.");
		window.document.querySelector("[data-annotation-target]")?.remove();
		let u = window.document.createElement("div");
		if (u.id = `annotation-target-${n.reference}`, u.dataset.annotationTarget = "", u.className = "annotation-target", u.setAttribute("oai-annotatable", e.label), u.setAttribute("aria-label", `Page ${Ar + 1} · ${e.code_path}`), Object.assign(u.style, {
			left: `${o}px`,
			top: `${s}px`,
			width: `${c - o}px`,
			height: `${l - s}px`
		}), window.document.body.append(u), !t.request(u).accepted) throw u.remove(), Error("Close any open annotation and retry when Codex is idle.");
		return B(""), { accepted: !0 };
	} catch (e) {
		return B(`Could not annotate: ${e.message}`, !0), { accepted: !1 };
	}
}
async function ei() {
	await n(), i(), nr = dn(Ur, Hr, tr);
	let t = await Ur("document");
	ar = t.revision;
	let a = t.fileName.replace(/\.html?$/i, "");
	window.document.querySelector("#filename").textContent = a, window.document.title = `${a} · CapCut`, await Ur("heartbeat", { id: er });
	let o = new URL(t.artifactUrl).origin;
	F = An(Bn, {
		allowedOrigins: o,
		targetOrigin: o
	}), rr = e(F), Bn.src = t.artifactUrl, F.handle(Fn.REQUEST_ANNOTATION, $r), F.handle(Pn.GET_FONT_CATALOG, () => ({
		...t.fontCatalog,
		noResultsLabel: r("No fonts found")
	})), F.handle(Pn.RESOLVE_FONT_FACES, ({ fontIds: e }) => ({
		fonts: t.fontFaces.filter((t) => e.includes(t.fontId)),
		missingFontIds: e.filter((e) => !t.fontFaces.some((t) => t.fontId === e))
	})), F.handle(Fn.LIST_IMAGE_REPLACEMENT_SOURCES, () => ({ sources: ["device"] })), F.handle(Fn.LIST_CANVAS_IMAGES, () => ({ images: [] })), F.handle(Fn.SELECT_IMAGE_REPLACEMENT, async ({ source: e, file: t }) => {
		if (e !== "device" || !t) return {
			replacement: null,
			status: "cancelled"
		};
		if (t.buffer.byteLength > 10485760) throw Error("Choose a local image smaller than 10 MiB");
		return { replacement: {
			kind: "url",
			...await Ur("image", {
				name: t.name,
				base64: Qr(t.buffer)
			})
		} };
	}), F.on(Mn.HISTORY_STATE_CHANGED, (e) => {
		gr = e.enabled, Gr(e);
	}), F.on(Mn.TOOL_ACTION, (e) => tr.tool(e)), F.on(In.SIDEBAR_COLLAPSED_CHANGED, (e) => tr.click(e.collapsed ? "close" : "expand")), F.on(In.EDIT_SELECTION_REQUESTED, async (e) => {
		I || cr || L !== "idle" || (await F.request(P.FINISH_ANIMATIONS), await F.request(Nn.ENABLE_SELECTION, {
			surfaceId: e.surfaceId,
			elementId: e.elementId
		}), gr = !0);
	}), F.on(In.PRESENTATION_READY, (e) => {
		rr(e.slideCount).catch((e) => B(e.message, !0)), e.mode === "fullscreen" && L !== "idle" && (br || tr.show("full_screen_preview"), br = !0, clearTimeout(Tr), Ar = e.slideIndex ?? 0, jr = e.slideCount, L === "playing" && (Wr(""), Bn.focus({ preventScroll: !0 })), Lr());
	}), F.on(In.ACTIVE_SLIDE_CHANGED, (e) => {
		tr.page(e, Ar, Pr?.type, Pr ? "presenter_view" : void 0), rr(e.slideCount).catch((e) => B(e.message, !0)), Or = e.activeSlideId, kr = e.codePath, Ar = e.slideIndex, jr = e.slideCount ?? jr, Lr();
	}), F.on(In.END_SCREEN_CHANGED, (e) => {
		Mr = e.isEndScreen, Lr();
	}), F.on(In.EXIT_REQUESTED, () => void z()), F.on(Ln.DOCUMENT_CHANGED, (e) => {
		if (nr.invalidatePreview(), lr || I) return;
		let t = {
			"slide-remove": "delete_page",
			"slide-reorder": "sort",
			"speaker-note": "edit_speech"
		}[e.reason];
		t && tr.click(t), or = !0, hr++, B("Unsaved changes"), clearTimeout(dr), dr = setTimeout(qr, 600);
	}), F.on(Ln.CONTENT_RENDERED, (e) => {
		tr.mounted(), rr(e.slideCount).catch((e) => B(e.message, !0)), nr.setPageCount(e.slideCount), nr.invalidatePreview(), sr = !0, !I && L === "idle" && Wr(""), B("Loaded · Autosave enabled");
	}), await F.connect(), await rr(), sr = !0, I = t.locked, Wr(I ? "Codex is editing. The presentation will refresh when ready." : ""), Zr();
}
qn.addEventListener("click", () => void zr()), Jn.addEventListener("click", () => {
	Yn.hidden = !Yn.hidden, Jn.setAttribute("aria-expanded", String(!Yn.hidden));
}), document.querySelector("#present-speaker").addEventListener("click", () => void Br("presenter")), document.querySelector("#presentation-speaker").addEventListener("click", () => void Br("presenter")), document.querySelector("#present-fullscreen").addEventListener("click", () => void zr("enter_fullscreen")), document.addEventListener("pointerdown", (e) => {
	e.target.closest(".present, #present-menu") || (Yn.hidden = !0, Jn.setAttribute("aria-expanded", "false"));
}), document.querySelector("#presentation-exit").addEventListener("click", () => {
	tr.click("exit_fullscreen"), z();
}), Xn.addEventListener("click", () => void Vr("previous")), Zn.addEventListener("click", () => void Vr("next")), Qn.addEventListener("click", () => void Vr("restart")), $n.addEventListener("click", () => {
	tr.click(document.fullscreenElement ? "exit_fullscreen" : "enter_fullscreen"), document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : Rr(), Bn.focus({ preventScroll: !0 });
}), document.addEventListener("fullscreenchange", () => {
	Lr(), Dr && !document.fullscreenElement && !Nr && z();
}), Gn.addEventListener("click", () => void Kr(Nn.UNDO)), Kn.addEventListener("click", () => void Kr(Nn.REDO)), window.addEventListener("keydown", (e) => {
	e.key === "Escape" && (Yn.hidden = !0, Jn.setAttribute("aria-expanded", "false"), L !== "idle" && z()), (e.metaKey || e.ctrlKey) && e.key === "Enter" && (e.preventDefault(), e.shiftKey ? Br("presenter") : zr()), L === "playing" && !e.target.closest("button, input, textarea, [contenteditable]") && ([
		"ArrowRight",
		"ArrowDown",
		"PageDown",
		" "
	].includes(e.key) ? (e.preventDefault(), Vr("next", e.key === "ArrowRight" ? "key_right" : "key_down")) : [
		"ArrowLeft",
		"ArrowUp",
		"PageUp"
	].includes(e.key) && (e.preventDefault(), Vr("previous", e.key === "ArrowLeft" ? "key_left" : "key_up"))), (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && (e.preventDefault(), qr());
}), Wn.addEventListener("click", () => {
	confirm("Reloading will discard unsaved edits. Continue?") && Jr().catch((e) => B(e.message, !0));
}), window.addEventListener("beforeunload", (e) => {
	(or || gr) && (e.preventDefault(), e.returnValue = "");
}), window.addEventListener("pagehide", () => {
	fetch("/api/editor-closed", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${zn}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			id: er,
			dirty: or || !!ir
		}),
		keepalive: !0
	}).catch(() => {}), pr = !0, Ir(), clearInterval(wr), clearTimeout(Tr), clearTimeout(fr), clearTimeout(dr), F?.destroy();
}), ei().catch((e) => {
	Wr(`Could not load: ${e.message}`), B(e.message, !0);
});
