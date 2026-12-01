var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t, n) => () => {
	if (n) throw n[0];
	try {
		return e && (t = e(e = 0)), t;
	} catch (e) {
		throw n = [e], e;
	}
}, s = (e, t) => () => (t || (e((t = { exports: {} }).exports, t), e = null), t.exports), c = (e, n) => {
	let r = {};
	for (var i in e) t(r, i, {
		get: e[i],
		enumerable: !0
	});
	return n || t(r, Symbol.toStringTag, { value: "Module" }), r;
}, l = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
}, u = (n, r, o) => (o = n == null ? {} : e(i(n)), l(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), d = (e) => a.call(e, "module.exports") ? e["module.exports"] : l(t({}, "__esModule", { value: !0 }), e);
function f(e) {
	"@babel/helpers - typeof";
	return f = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, f(e);
}
var p = o((() => {}));
function m(e, t) {
	if (f(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (f(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
var h = o((() => {
	p();
}));
function g(e) {
	var t = m(e, "string");
	return f(t) == "symbol" ? t : t + "";
}
var _ = o((() => {
	p(), h();
}));
function v(e, t, n) {
	return (t = g(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
var y = o((() => {
	_();
}));
function b(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : Object(arguments[t]), r = Object.keys(n);
		typeof Object.getOwnPropertySymbols == "function" && r.push.apply(r, Object.getOwnPropertySymbols(n).filter(function(e) {
			return Object.getOwnPropertyDescriptor(n, e).enumerable;
		})), r.forEach(function(t) {
			v(e, t, n[t]);
		});
	}
	return e;
}
var x = o((() => {
	y();
}));
function S(e, t) {
	if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
}
var C = o((() => {}));
function ee(e, t) {
	for (var n = 0; n < t.length; n++) {
		var r = t[n];
		r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, g(r.key), r);
	}
}
function w(e, t, n) {
	return t && ee(e.prototype, t), n && ee(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
}
var T = o((() => {
	_();
}));
function E(e) {
	if (e === void 0) throw ReferenceError("this hasn't been initialised - super() hasn't been called");
	return e;
}
var D = o((() => {}));
function O(e, t) {
	if (t && (f(t) == "object" || typeof t == "function")) return t;
	if (t !== void 0) throw TypeError("Derived constructors may only return object or undefined");
	return E(e);
}
var k = o((() => {
	p(), D();
}));
function A(e) {
	return A = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(e) {
		return e.__proto__ || Object.getPrototypeOf(e);
	}, A(e);
}
var j = o((() => {}));
function M(e, t) {
	return M = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(e, t) {
		return e.__proto__ = t, e;
	}, M(e, t);
}
var N = o((() => {}));
function P(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Super expression must either be null or a function");
	e.prototype = Object.create(t && t.prototype, { constructor: {
		value: e,
		writable: !0,
		configurable: !0
	} }), Object.defineProperty(e, "prototype", { writable: !1 }), t && M(e, t);
}
var F = o((() => {
	N();
})), te = /* @__PURE__ */ c({ default: () => ke });
function I() {
	var e, t, n = new Promise(function(n, r) {
		e = n, t = r;
	});
	return n.resolve = e, n.reject = t, n;
}
function ne(e) {
	return e == null ? "" : "" + e;
}
function re(e, t, n) {
	e.forEach(function(e) {
		t[e] && (n[e] = t[e]);
	});
}
function ie(e, t, n) {
	function r(e) {
		return e && e.indexOf("###") > -1 ? e.replace(/###/g, ".") : e;
	}
	function i() {
		return !e || typeof e == "string";
	}
	for (var a = typeof t == "string" ? t.split(".") : [].concat(t); a.length > 1;) {
		if (i()) return {};
		var o = r(a.shift());
		!e[o] && n && (e[o] = new n()), e = Object.prototype.hasOwnProperty.call(e, o) ? e[o] : {};
	}
	return i() ? {} : {
		obj: e,
		k: r(a.shift())
	};
}
function ae(e, t, n) {
	var r = ie(e, t, Object), i = r.obj, a = r.k;
	i[a] = n;
}
function oe(e, t, n, r) {
	var i = ie(e, t, Object), a = i.obj, o = i.k;
	a[o] = a[o] || [], r && (a[o] = a[o].concat(n)), r || a[o].push(n);
}
function se(e, t) {
	var n = ie(e, t), r = n.obj, i = n.k;
	if (r) return r[i];
}
function ce(e, t, n) {
	var r = se(e, n);
	return r === void 0 ? se(t, n) : r;
}
function le(e, t, n) {
	for (var r in t) r !== "__proto__" && r !== "constructor" && (r in e ? typeof e[r] == "string" || e[r] instanceof String || typeof t[r] == "string" || t[r] instanceof String ? n && (e[r] = t[r]) : le(e[r], t[r], n) : e[r] = t[r]);
	return e;
}
function L(e) {
	return e.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, "\\$&");
}
function ue(e) {
	return typeof e == "string" ? e.replace(/[&<>"'\/]/g, function(e) {
		return ve[e];
	}) : e;
}
function de(e) {
	return e.charAt(0).toUpperCase() + e.slice(1);
}
function fe() {
	var e = {};
	return we.forEach(function(t) {
		t.lngs.forEach(function(n) {
			e[n] = {
				numbers: t.nr,
				plurals: Te[t.fc]
			};
		});
	}), e;
}
function pe(e, t) {
	for (var n = e.indexOf(t); n !== -1;) e.splice(n, 1), n = e.indexOf(t);
}
function me() {
	return {
		debug: !1,
		initImmediate: !0,
		ns: ["translation"],
		defaultNS: ["translation"],
		fallbackLng: ["dev"],
		fallbackNS: !1,
		whitelist: !1,
		nonExplicitWhitelist: !1,
		supportedLngs: !1,
		nonExplicitSupportedLngs: !1,
		load: "all",
		preload: !1,
		simplifyPluralSuffix: !0,
		keySeparator: ".",
		nsSeparator: ":",
		pluralSeparator: "_",
		contextSeparator: "_",
		partialBundledLanguages: !1,
		saveMissing: !1,
		updateMissing: !1,
		saveMissingTo: "fallback",
		saveMissingPlurals: !0,
		missingKeyHandler: !1,
		missingInterpolationHandler: !1,
		postProcess: !1,
		postProcessPassResolved: !1,
		returnNull: !0,
		returnEmptyString: !0,
		returnObjects: !1,
		joinArrays: !1,
		returnedObjectHandler: !1,
		parseMissingKeyHandler: !1,
		appendNamespaceToMissingKey: !1,
		appendNamespaceToCIMode: !1,
		overloadTranslationOptionHandler: function(e) {
			var t = {};
			if (f(e[1]) === "object" && (t = e[1]), typeof e[1] == "string" && (t.defaultValue = e[1]), typeof e[2] == "string" && (t.tDescription = e[2]), f(e[2]) === "object" || f(e[3]) === "object") {
				var n = e[3] || e[2];
				Object.keys(n).forEach(function(e) {
					t[e] = n[e];
				});
			}
			return t;
		},
		interpolation: {
			escapeValue: !0,
			format: function(e, t, n, r) {
				return e;
			},
			prefix: "{{",
			suffix: "}}",
			formatSeparator: ",",
			unescapePrefix: "-",
			nestingPrefix: "$t(",
			nestingSuffix: ")",
			nestingOptionsSeparator: ",",
			maxReplaces: 1e3,
			skipOnVariables: !1
		}
	};
}
function he(e) {
	return typeof e.ns == "string" && (e.ns = [e.ns]), typeof e.fallbackLng == "string" && (e.fallbackLng = [e.fallbackLng]), typeof e.fallbackNS == "string" && (e.fallbackNS = [e.fallbackNS]), e.whitelist && (e.whitelist && e.whitelist.indexOf("cimode") < 0 && (e.whitelist = e.whitelist.concat(["cimode"])), e.supportedLngs = e.whitelist), e.nonExplicitWhitelist && (e.nonExplicitSupportedLngs = e.nonExplicitWhitelist), e.supportedLngs && e.supportedLngs.indexOf("cimode") < 0 && (e.supportedLngs = e.supportedLngs.concat(["cimode"])), e;
}
function ge() {}
var _e, R, z, ve, B, ye, be, xe, Se, Ce, we, Te, Ee, De, Oe, ke, Ae = o((() => {
	p(), x(), C(), T(), k(), j(), D(), F(), _e = {
		type: "logger",
		log: function(e) {
			this.output("log", e);
		},
		warn: function(e) {
			this.output("warn", e);
		},
		error: function(e) {
			this.output("error", e);
		},
		output: function(e, t) {
			console && console[e] && console[e].apply(console, t);
		}
	}, R = new (function() {
		function e(t) {
			var n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			S(this, e), this.init(t, n);
		}
		return w(e, [
			{
				key: "init",
				value: function(e) {
					var t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
					this.prefix = t.prefix || "i18next:", this.logger = e || _e, this.options = t, this.debug = t.debug;
				}
			},
			{
				key: "setDebug",
				value: function(e) {
					this.debug = e;
				}
			},
			{
				key: "log",
				value: function() {
					var e = [...arguments];
					return this.forward(e, "log", "", !0);
				}
			},
			{
				key: "warn",
				value: function() {
					var e = [...arguments];
					return this.forward(e, "warn", "", !0);
				}
			},
			{
				key: "error",
				value: function() {
					var e = [...arguments];
					return this.forward(e, "error", "");
				}
			},
			{
				key: "deprecate",
				value: function() {
					var e = [...arguments];
					return this.forward(e, "warn", "WARNING DEPRECATED: ", !0);
				}
			},
			{
				key: "forward",
				value: function(e, t, n, r) {
					return r && !this.debug ? null : (typeof e[0] == "string" && (e[0] = `${n}${this.prefix} ${e[0]}`), this.logger[t](e));
				}
			},
			{
				key: "create",
				value: function(t) {
					return new e(this.logger, b({}, { prefix: `${this.prefix}:${t}:` }, this.options));
				}
			}
		]), e;
	}())(), z = function() {
		function e() {
			S(this, e), this.observers = {};
		}
		return w(e, [
			{
				key: "on",
				value: function(e, t) {
					var n = this;
					return e.split(" ").forEach(function(e) {
						n.observers[e] = n.observers[e] || [], n.observers[e].push(t);
					}), this;
				}
			},
			{
				key: "off",
				value: function(e, t) {
					if (this.observers[e]) {
						if (!t) {
							delete this.observers[e];
							return;
						}
						this.observers[e] = this.observers[e].filter(function(e) {
							return e !== t;
						});
					}
				}
			},
			{
				key: "emit",
				value: function(e) {
					var t = [...arguments].slice(1);
					this.observers[e] && [].concat(this.observers[e]).forEach(function(e) {
						e.apply(void 0, t);
					}), this.observers["*"] && [].concat(this.observers["*"]).forEach(function(n) {
						n.apply(n, [e].concat(t));
					});
				}
			}
		]), e;
	}(), ve = {
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		"\"": "&quot;",
		"'": "&#39;",
		"/": "&#x2F;"
	}, B = typeof window < "u" && window.navigator && window.navigator.userAgent && window.navigator.userAgent.indexOf("MSIE") > -1, ye = function(e) {
		P(t, e);
		function t(e) {
			var n, r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {
				ns: ["translation"],
				defaultNS: "translation"
			};
			return S(this, t), n = O(this, A(t).call(this)), B && z.call(E(n)), n.data = e || {}, n.options = r, n.options.keySeparator === void 0 && (n.options.keySeparator = "."), n;
		}
		return w(t, [
			{
				key: "addNamespaces",
				value: function(e) {
					this.options.ns.indexOf(e) < 0 && this.options.ns.push(e);
				}
			},
			{
				key: "removeNamespaces",
				value: function(e) {
					var t = this.options.ns.indexOf(e);
					t > -1 && this.options.ns.splice(t, 1);
				}
			},
			{
				key: "getResource",
				value: function(e, t, n) {
					var r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : {}, i = r.keySeparator === void 0 ? this.options.keySeparator : r.keySeparator, a = [e, t];
					return n && typeof n != "string" && (a = a.concat(n)), n && typeof n == "string" && (a = a.concat(i ? n.split(i) : n)), e.indexOf(".") > -1 && (a = e.split(".")), se(this.data, a);
				}
			},
			{
				key: "addResource",
				value: function(e, t, n, r) {
					var i = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : { silent: !1 }, a = this.options.keySeparator;
					a === void 0 && (a = ".");
					var o = [e, t];
					n && (o = o.concat(a ? n.split(a) : n)), e.indexOf(".") > -1 && (o = e.split("."), r = t, t = o[1]), this.addNamespaces(t), ae(this.data, o, r), i.silent || this.emit("added", e, t, n, r);
				}
			},
			{
				key: "addResources",
				value: function(e, t, n) {
					var r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : { silent: !1 };
					for (var i in n) (typeof n[i] == "string" || Object.prototype.toString.apply(n[i]) === "[object Array]") && this.addResource(e, t, i, n[i], { silent: !0 });
					r.silent || this.emit("added", e, t, n);
				}
			},
			{
				key: "addResourceBundle",
				value: function(e, t, n, r, i) {
					var a = arguments.length > 5 && arguments[5] !== void 0 ? arguments[5] : { silent: !1 }, o = [e, t];
					e.indexOf(".") > -1 && (o = e.split("."), r = n, n = t, t = o[1]), this.addNamespaces(t);
					var s = se(this.data, o) || {};
					r ? le(s, n, i) : s = b({}, s, n), ae(this.data, o, s), a.silent || this.emit("added", e, t, n);
				}
			},
			{
				key: "removeResourceBundle",
				value: function(e, t) {
					this.hasResourceBundle(e, t) && delete this.data[e][t], this.removeNamespaces(t), this.emit("removed", e, t);
				}
			},
			{
				key: "hasResourceBundle",
				value: function(e, t) {
					return this.getResource(e, t) !== void 0;
				}
			},
			{
				key: "getResourceBundle",
				value: function(e, t) {
					return t ||= this.options.defaultNS, this.options.compatibilityAPI === "v1" ? b({}, {}, this.getResource(e, t)) : this.getResource(e, t);
				}
			},
			{
				key: "getDataByLanguage",
				value: function(e) {
					return this.data[e];
				}
			},
			{
				key: "toJSON",
				value: function() {
					return this.data;
				}
			}
		]), t;
	}(z), be = {
		processors: {},
		addPostProcessor: function(e) {
			this.processors[e.name] = e;
		},
		handle: function(e, t, n, r, i) {
			var a = this;
			return e.forEach(function(e) {
				a.processors[e] && (t = a.processors[e].process(t, n, r, i));
			}), t;
		}
	}, xe = {}, Se = function(e) {
		P(t, e);
		function t(e) {
			var n, r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return S(this, t), n = O(this, A(t).call(this)), B && z.call(E(n)), re([
				"resourceStore",
				"languageUtils",
				"pluralResolver",
				"interpolator",
				"backendConnector",
				"i18nFormat",
				"utils"
			], e, E(n)), n.options = r, n.options.keySeparator === void 0 && (n.options.keySeparator = "."), n.logger = R.create("translator"), n;
		}
		return w(t, [
			{
				key: "changeLanguage",
				value: function(e) {
					e && (this.language = e);
				}
			},
			{
				key: "exists",
				value: function(e) {
					var t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : { interpolation: {} }, n = this.resolve(e, t);
					return n && n.res !== void 0;
				}
			},
			{
				key: "extractFromKey",
				value: function(e, t) {
					var n = t.nsSeparator === void 0 ? this.options.nsSeparator : t.nsSeparator;
					n === void 0 && (n = ":");
					var r = t.keySeparator === void 0 ? this.options.keySeparator : t.keySeparator, i = t.ns || this.options.defaultNS;
					if (n && e.indexOf(n) > -1) {
						var a = e.match(this.interpolator.nestingRegexp);
						if (a && a.length > 0) return {
							key: e,
							namespaces: i
						};
						var o = e.split(n);
						(n !== r || n === r && this.options.ns.indexOf(o[0]) > -1) && (i = o.shift()), e = o.join(r);
					}
					return typeof i == "string" && (i = [i]), {
						key: e,
						namespaces: i
					};
				}
			},
			{
				key: "translate",
				value: function(e, n, r) {
					var i = this;
					if (f(n) !== "object" && this.options.overloadTranslationOptionHandler && (n = this.options.overloadTranslationOptionHandler(arguments)), n ||= {}, e == null) return "";
					Array.isArray(e) || (e = [String(e)]);
					var a = n.keySeparator === void 0 ? this.options.keySeparator : n.keySeparator, o = this.extractFromKey(e[e.length - 1], n), s = o.key, c = o.namespaces, l = c[c.length - 1], u = n.lng || this.language, d = n.appendNamespaceToCIMode || this.options.appendNamespaceToCIMode;
					if (u && u.toLowerCase() === "cimode") return d ? l + (n.nsSeparator || this.options.nsSeparator) + s : s;
					var p = this.resolve(e, n), m = p && p.res, h = p && p.usedKey || s, g = p && p.exactUsedKey || s, _ = Object.prototype.toString.apply(m), v = [
						"[object Number]",
						"[object Function]",
						"[object RegExp]"
					], y = n.joinArrays === void 0 ? this.options.joinArrays : n.joinArrays, x = !this.i18nFormat || this.i18nFormat.handleAsObject;
					if (x && m && typeof m != "string" && typeof m != "boolean" && typeof m != "number" && v.indexOf(_) < 0 && (typeof y != "string" || _ !== "[object Array]")) {
						if (!n.returnObjects && !this.options.returnObjects) return this.logger.warn("accessing an object - but returnObjects options is not enabled!"), this.options.returnedObjectHandler ? this.options.returnedObjectHandler(h, m, n) : `key '${s} (${this.language})' returned an object instead of string.`;
						if (a) {
							var S = _ === "[object Array]", C = S ? [] : {}, ee = S ? g : h;
							for (var w in m) if (Object.prototype.hasOwnProperty.call(m, w)) {
								var T = `${ee}${a}${w}`;
								C[w] = this.translate(T, b({}, n, {
									joinArrays: !1,
									ns: c
								})), C[w] === T && (C[w] = m[w]);
							}
							m = C;
						}
					} else if (x && typeof y == "string" && _ === "[object Array]") m = m.join(y), m &&= this.extendTranslation(m, e, n, r);
					else {
						var E = !1, D = !1, O = n.count !== void 0 && typeof n.count != "string", k = t.hasDefaultValue(n), A = O ? this.pluralResolver.getSuffix(u, n.count) : "", j = n[`defaultValue${A}`] || n.defaultValue;
						!this.isValidLookup(m) && k && (E = !0, m = j), this.isValidLookup(m) || (D = !0, m = s);
						var M = k && j !== m && this.options.updateMissing;
						if (D || E || M) {
							if (this.logger.log(M ? "updateKey" : "missingKey", u, l, s, M ? j : m), a) {
								var N = this.resolve(s, b({}, n, { keySeparator: !1 }));
								N && N.res && this.logger.warn("Seems the loaded translations were in flat JSON format instead of nested. Either set keySeparator: false on init or make sure your translations are published in nested format.");
							}
							var P = [], F = this.languageUtils.getFallbackCodes(this.options.fallbackLng, n.lng || this.language);
							if (this.options.saveMissingTo === "fallback" && F && F[0]) for (var te = 0; te < F.length; te++) P.push(F[te]);
							else this.options.saveMissingTo === "all" ? P = this.languageUtils.toResolveHierarchy(n.lng || this.language) : P.push(n.lng || this.language);
							var I = function(e, t, r) {
								i.options.missingKeyHandler ? i.options.missingKeyHandler(e, l, t, M ? r : m, M, n) : i.backendConnector && i.backendConnector.saveMissing && i.backendConnector.saveMissing(e, l, t, M ? r : m, M, n), i.emit("missingKey", e, l, t, m);
							};
							this.options.saveMissing && (this.options.saveMissingPlurals && O ? P.forEach(function(e) {
								i.pluralResolver.getSuffixes(e).forEach(function(t) {
									I([e], s + t, n[`defaultValue${t}`] || j);
								});
							}) : I(P, s, j));
						}
						m = this.extendTranslation(m, e, n, p, r), D && m === s && this.options.appendNamespaceToMissingKey && (m = `${l}:${s}`), D && this.options.parseMissingKeyHandler && (m = this.options.parseMissingKeyHandler(m));
					}
					return m;
				}
			},
			{
				key: "extendTranslation",
				value: function(e, t, n, r, i) {
					var a = this;
					if (this.i18nFormat && this.i18nFormat.parse) e = this.i18nFormat.parse(e, n, r.usedLng, r.usedNS, r.usedKey, { resolved: r });
					else if (!n.skipInterpolation) {
						n.interpolation && this.interpolator.init(b({}, n, { interpolation: b({}, this.options.interpolation, n.interpolation) }));
						var o = n.interpolation && n.interpolation.skipOnVariables || this.options.interpolation.skipOnVariables, s;
						if (o) {
							var c = e.match(this.interpolator.nestingRegexp);
							s = c && c.length;
						}
						var l = n.replace && typeof n.replace != "string" ? n.replace : n;
						if (this.options.interpolation.defaultVariables && (l = b({}, this.options.interpolation.defaultVariables, l)), e = this.interpolator.interpolate(e, l, n.lng || this.language, n), o) {
							var u = e.match(this.interpolator.nestingRegexp), d = u && u.length;
							s < d && (n.nest = !1);
						}
						n.nest !== !1 && (e = this.interpolator.nest(e, function() {
							var e = [...arguments];
							return i && i[0] === e[0] && !n.context ? (a.logger.warn(`It seems you are nesting recursively key: ${e[0]} in key: ${t[0]}`), null) : a.translate.apply(a, e.concat([t]));
						}, n)), n.interpolation && this.interpolator.reset();
					}
					var f = n.postProcess || this.options.postProcess, p = typeof f == "string" ? [f] : f;
					return e != null && p && p.length && n.applyPostProcessor !== !1 && (e = be.handle(p, e, t, this.options && this.options.postProcessPassResolved ? b({ i18nResolved: r }, n) : n, this)), e;
				}
			},
			{
				key: "resolve",
				value: function(e) {
					var t = this, n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, r, i, a, o, s;
					return typeof e == "string" && (e = [e]), e.forEach(function(e) {
						if (!t.isValidLookup(r)) {
							var c = t.extractFromKey(e, n), l = c.key;
							i = l;
							var u = c.namespaces;
							t.options.fallbackNS && (u = u.concat(t.options.fallbackNS));
							var d = n.count !== void 0 && typeof n.count != "string", f = n.context !== void 0 && typeof n.context == "string" && n.context !== "", p = n.lngs ? n.lngs : t.languageUtils.toResolveHierarchy(n.lng || t.language, n.fallbackLng);
							u.forEach(function(e) {
								t.isValidLookup(r) || (s = e, !xe[`${p[0]}-${e}`] && t.utils && t.utils.hasLoadedNamespace && !t.utils.hasLoadedNamespace(s) && (xe[`${p[0]}-${e}`] = !0, t.logger.warn(`key "${i}" for languages "${p.join(", ")}" won't get resolved as namespace "${s}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!")), p.forEach(function(i) {
									if (!t.isValidLookup(r)) {
										o = i;
										var s = l, c = [s];
										if (t.i18nFormat && t.i18nFormat.addLookupKeys) t.i18nFormat.addLookupKeys(c, l, i, e, n);
										else {
											var u;
											d && (u = t.pluralResolver.getSuffix(i, n.count)), d && f && c.push(s + u), f && c.push(s += `${t.options.contextSeparator}${n.context}`), d && c.push(s += u);
										}
										for (var p; p = c.pop();) t.isValidLookup(r) || (a = p, r = t.getResource(i, e, p, n));
									}
								}));
							});
						}
					}), {
						res: r,
						usedKey: i,
						exactUsedKey: a,
						usedLng: o,
						usedNS: s
					};
				}
			},
			{
				key: "isValidLookup",
				value: function(e) {
					return e !== void 0 && !(!this.options.returnNull && e === null) && !(!this.options.returnEmptyString && e === "");
				}
			},
			{
				key: "getResource",
				value: function(e, t, n) {
					var r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : {};
					return this.i18nFormat && this.i18nFormat.getResource ? this.i18nFormat.getResource(e, t, n, r) : this.resourceStore.getResource(e, t, n, r);
				}
			}
		], [{
			key: "hasDefaultValue",
			value: function(e) {
				var t = "defaultValue";
				for (var n in e) if (Object.prototype.hasOwnProperty.call(e, n) && t === n.substring(0, t.length) && e[n] !== void 0) return !0;
				return !1;
			}
		}]), t;
	}(z), Ce = function() {
		function e(t) {
			S(this, e), this.options = t, this.whitelist = this.options.supportedLngs || !1, this.supportedLngs = this.options.supportedLngs || !1, this.logger = R.create("languageUtils");
		}
		return w(e, [
			{
				key: "getScriptPartFromCode",
				value: function(e) {
					if (!e || e.indexOf("-") < 0) return null;
					var t = e.split("-");
					return t.length === 2 || (t.pop(), t[t.length - 1].toLowerCase() === "x") ? null : this.formatLanguageCode(t.join("-"));
				}
			},
			{
				key: "getLanguagePartFromCode",
				value: function(e) {
					if (!e || e.indexOf("-") < 0) return e;
					var t = e.split("-");
					return this.formatLanguageCode(t[0]);
				}
			},
			{
				key: "formatLanguageCode",
				value: function(e) {
					if (typeof e == "string" && e.indexOf("-") > -1) {
						var t = [
							"hans",
							"hant",
							"latn",
							"cyrl",
							"cans",
							"mong",
							"arab"
						], n = e.split("-");
						return this.options.lowerCaseLng ? n = n.map(function(e) {
							return e.toLowerCase();
						}) : n.length === 2 ? (n[0] = n[0].toLowerCase(), n[1] = n[1].toUpperCase(), t.indexOf(n[1].toLowerCase()) > -1 && (n[1] = de(n[1].toLowerCase()))) : n.length === 3 && (n[0] = n[0].toLowerCase(), n[1].length === 2 && (n[1] = n[1].toUpperCase()), n[0] !== "sgn" && n[2].length === 2 && (n[2] = n[2].toUpperCase()), t.indexOf(n[1].toLowerCase()) > -1 && (n[1] = de(n[1].toLowerCase())), t.indexOf(n[2].toLowerCase()) > -1 && (n[2] = de(n[2].toLowerCase()))), n.join("-");
					}
					return this.options.cleanCode || this.options.lowerCaseLng ? e.toLowerCase() : e;
				}
			},
			{
				key: "isWhitelisted",
				value: function(e) {
					return this.logger.deprecate("languageUtils.isWhitelisted", "function \"isWhitelisted\" will be renamed to \"isSupportedCode\" in the next major - please make sure to rename it's usage asap."), this.isSupportedCode(e);
				}
			},
			{
				key: "isSupportedCode",
				value: function(e) {
					return (this.options.load === "languageOnly" || this.options.nonExplicitSupportedLngs) && (e = this.getLanguagePartFromCode(e)), !this.supportedLngs || !this.supportedLngs.length || this.supportedLngs.indexOf(e) > -1;
				}
			},
			{
				key: "getBestMatchFromCodes",
				value: function(e) {
					var t = this;
					if (!e) return null;
					var n;
					return e.forEach(function(e) {
						if (!n) {
							var r = t.formatLanguageCode(e);
							(!t.options.supportedLngs || t.isSupportedCode(r)) && (n = r);
						}
					}), !n && this.options.supportedLngs && e.forEach(function(e) {
						if (!n) {
							var r = t.getLanguagePartFromCode(e);
							if (t.isSupportedCode(r)) return n = r;
							n = t.options.supportedLngs.find(function(e) {
								if (e.indexOf(r) === 0) return e;
							});
						}
					}), n ||= this.getFallbackCodes(this.options.fallbackLng)[0], n;
				}
			},
			{
				key: "getFallbackCodes",
				value: function(e, t) {
					if (!e) return [];
					if (typeof e == "function" && (e = e(t)), typeof e == "string" && (e = [e]), Object.prototype.toString.apply(e) === "[object Array]") return e;
					if (!t) return e.default || [];
					var n = e[t];
					return n ||= e[this.getScriptPartFromCode(t)], n ||= e[this.formatLanguageCode(t)], n ||= e[this.getLanguagePartFromCode(t)], n ||= e.default, n || [];
				}
			},
			{
				key: "toResolveHierarchy",
				value: function(e, t) {
					var n = this, r = this.getFallbackCodes(t || this.options.fallbackLng || [], e), i = [], a = function(e) {
						e && (n.isSupportedCode(e) ? i.push(e) : n.logger.warn(`rejecting language code not found in supportedLngs: ${e}`));
					};
					return typeof e == "string" && e.indexOf("-") > -1 ? (this.options.load !== "languageOnly" && a(this.formatLanguageCode(e)), this.options.load !== "languageOnly" && this.options.load !== "currentOnly" && a(this.getScriptPartFromCode(e)), this.options.load !== "currentOnly" && a(this.getLanguagePartFromCode(e))) : typeof e == "string" && a(this.formatLanguageCode(e)), r.forEach(function(e) {
						i.indexOf(e) < 0 && a(n.formatLanguageCode(e));
					}), i;
				}
			}
		]), e;
	}(), we = [
		{
			lngs: [
				"ach",
				"ak",
				"am",
				"arn",
				"br",
				"fil",
				"gun",
				"ln",
				"mfe",
				"mg",
				"mi",
				"oc",
				"pt",
				"pt-BR",
				"tg",
				"tl",
				"ti",
				"tr",
				"uz",
				"wa"
			],
			nr: [1, 2],
			fc: 1
		},
		{
			lngs: /* @__PURE__ */ "af.an.ast.az.bg.bn.ca.da.de.dev.el.en.eo.es.et.eu.fi.fo.fur.fy.gl.gu.ha.hi.hu.hy.ia.it.kn.ku.lb.mai.ml.mn.mr.nah.nap.nb.ne.nl.nn.no.nso.pa.pap.pms.ps.pt-PT.rm.sco.se.si.so.son.sq.sv.sw.ta.te.tk.ur.yo".split("."),
			nr: [1, 2],
			fc: 2
		},
		{
			lngs: [
				"ay",
				"bo",
				"cgg",
				"fa",
				"ht",
				"id",
				"ja",
				"jbo",
				"ka",
				"kk",
				"km",
				"ko",
				"ky",
				"lo",
				"ms",
				"sah",
				"su",
				"th",
				"tt",
				"ug",
				"vi",
				"wo",
				"zh"
			],
			nr: [1],
			fc: 3
		},
		{
			lngs: [
				"be",
				"bs",
				"cnr",
				"dz",
				"hr",
				"ru",
				"sr",
				"uk"
			],
			nr: [
				1,
				2,
				5
			],
			fc: 4
		},
		{
			lngs: ["ar"],
			nr: [
				0,
				1,
				2,
				3,
				11,
				100
			],
			fc: 5
		},
		{
			lngs: ["cs", "sk"],
			nr: [
				1,
				2,
				5
			],
			fc: 6
		},
		{
			lngs: ["csb", "pl"],
			nr: [
				1,
				2,
				5
			],
			fc: 7
		},
		{
			lngs: ["cy"],
			nr: [
				1,
				2,
				3,
				8
			],
			fc: 8
		},
		{
			lngs: ["fr"],
			nr: [1, 2],
			fc: 9
		},
		{
			lngs: ["ga"],
			nr: [
				1,
				2,
				3,
				7,
				11
			],
			fc: 10
		},
		{
			lngs: ["gd"],
			nr: [
				1,
				2,
				3,
				20
			],
			fc: 11
		},
		{
			lngs: ["is"],
			nr: [1, 2],
			fc: 12
		},
		{
			lngs: ["jv"],
			nr: [0, 1],
			fc: 13
		},
		{
			lngs: ["kw"],
			nr: [
				1,
				2,
				3,
				4
			],
			fc: 14
		},
		{
			lngs: ["lt"],
			nr: [
				1,
				2,
				10
			],
			fc: 15
		},
		{
			lngs: ["lv"],
			nr: [
				1,
				2,
				0
			],
			fc: 16
		},
		{
			lngs: ["mk"],
			nr: [1, 2],
			fc: 17
		},
		{
			lngs: ["mnk"],
			nr: [
				0,
				1,
				2
			],
			fc: 18
		},
		{
			lngs: ["mt"],
			nr: [
				1,
				2,
				11,
				20
			],
			fc: 19
		},
		{
			lngs: ["or"],
			nr: [2, 1],
			fc: 2
		},
		{
			lngs: ["ro"],
			nr: [
				1,
				2,
				20
			],
			fc: 20
		},
		{
			lngs: ["sl"],
			nr: [
				5,
				1,
				2,
				3
			],
			fc: 21
		},
		{
			lngs: ["he", "iw"],
			nr: [
				1,
				2,
				20,
				21
			],
			fc: 22
		}
	], Te = {
		1: function(e) {
			return Number(e > 1);
		},
		2: function(e) {
			return Number(e != 1);
		},
		3: function(e) {
			return 0;
		},
		4: function(e) {
			return Number(e % 10 == 1 && e % 100 != 11 ? 0 : e % 10 >= 2 && e % 10 <= 4 && (e % 100 < 10 || e % 100 >= 20) ? 1 : 2);
		},
		5: function(e) {
			return Number(e == 0 ? 0 : e == 1 ? 1 : e == 2 ? 2 : e % 100 >= 3 && e % 100 <= 10 ? 3 : e % 100 >= 11 ? 4 : 5);
		},
		6: function(e) {
			return Number(e == 1 ? 0 : e >= 2 && e <= 4 ? 1 : 2);
		},
		7: function(e) {
			return Number(e == 1 ? 0 : e % 10 >= 2 && e % 10 <= 4 && (e % 100 < 10 || e % 100 >= 20) ? 1 : 2);
		},
		8: function(e) {
			return Number(e == 1 ? 0 : e == 2 ? 1 : e != 8 && e != 11 ? 2 : 3);
		},
		9: function(e) {
			return Number(e >= 2);
		},
		10: function(e) {
			return Number(e == 1 ? 0 : e == 2 ? 1 : e < 7 ? 2 : e < 11 ? 3 : 4);
		},
		11: function(e) {
			return Number(e == 1 || e == 11 ? 0 : e == 2 || e == 12 ? 1 : e > 2 && e < 20 ? 2 : 3);
		},
		12: function(e) {
			return Number(e % 10 != 1 || e % 100 == 11);
		},
		13: function(e) {
			return Number(e !== 0);
		},
		14: function(e) {
			return Number(e == 1 ? 0 : e == 2 ? 1 : e == 3 ? 2 : 3);
		},
		15: function(e) {
			return Number(e % 10 == 1 && e % 100 != 11 ? 0 : e % 10 >= 2 && (e % 100 < 10 || e % 100 >= 20) ? 1 : 2);
		},
		16: function(e) {
			return Number(e % 10 == 1 && e % 100 != 11 ? 0 : e === 0 ? 2 : 1);
		},
		17: function(e) {
			return Number(e == 1 || e % 10 == 1 && e % 100 != 11 ? 0 : 1);
		},
		18: function(e) {
			return Number(e == 0 ? 0 : e == 1 ? 1 : 2);
		},
		19: function(e) {
			return Number(e == 1 ? 0 : e == 0 || e % 100 > 1 && e % 100 < 11 ? 1 : e % 100 > 10 && e % 100 < 20 ? 2 : 3);
		},
		20: function(e) {
			return Number(e == 1 ? 0 : e == 0 || e % 100 > 0 && e % 100 < 20 ? 1 : 2);
		},
		21: function(e) {
			return Number(e % 100 == 1 ? 1 : e % 100 == 2 ? 2 : e % 100 == 3 || e % 100 == 4 ? 3 : 0);
		},
		22: function(e) {
			return Number(e == 1 ? 0 : e == 2 ? 1 : (e < 0 || e > 10) && e % 10 == 0 ? 2 : 3);
		}
	}, Ee = function() {
		function e(t) {
			var n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			S(this, e), this.languageUtils = t, this.options = n, this.logger = R.create("pluralResolver"), this.rules = fe();
		}
		return w(e, [
			{
				key: "addRule",
				value: function(e, t) {
					this.rules[e] = t;
				}
			},
			{
				key: "getRule",
				value: function(e) {
					return this.rules[e] || this.rules[this.languageUtils.getLanguagePartFromCode(e)];
				}
			},
			{
				key: "needsPlural",
				value: function(e) {
					var t = this.getRule(e);
					return t && t.numbers.length > 1;
				}
			},
			{
				key: "getPluralFormsOfKey",
				value: function(e, t) {
					return this.getSuffixes(e).map(function(e) {
						return t + e;
					});
				}
			},
			{
				key: "getSuffixes",
				value: function(e) {
					var t = this, n = this.getRule(e);
					return n ? n.numbers.map(function(n) {
						return t.getSuffix(e, n);
					}) : [];
				}
			},
			{
				key: "getSuffix",
				value: function(e, t) {
					var n = this, r = this.getRule(e);
					if (r) {
						var i = r.noAbs ? r.plurals(t) : r.plurals(Math.abs(t)), a = r.numbers[i];
						this.options.simplifyPluralSuffix && r.numbers.length === 2 && r.numbers[0] === 1 && (a === 2 ? a = "plural" : a === 1 && (a = ""));
						var o = function() {
							return n.options.prepend && a.toString() ? n.options.prepend + a.toString() : a.toString();
						};
						return this.options.compatibilityJSON === "v1" ? a === 1 ? "" : typeof a == "number" ? `_plural_${a.toString()}` : o() : this.options.compatibilityJSON === "v2" || this.options.simplifyPluralSuffix && r.numbers.length === 2 && r.numbers[0] === 1 ? o() : this.options.prepend && i.toString() ? this.options.prepend + i.toString() : i.toString();
					}
					return this.logger.warn(`no plural rule found for: ${e}`), "";
				}
			}
		]), e;
	}(), De = function() {
		function e() {
			var t = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
			S(this, e), this.logger = R.create("interpolator"), this.options = t, this.format = t.interpolation && t.interpolation.format || function(e) {
				return e;
			}, this.init(t);
		}
		return w(e, [
			{
				key: "init",
				value: function() {
					var e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
					e.interpolation ||= { escapeValue: !0 };
					var t = e.interpolation;
					this.escape = t.escape === void 0 ? ue : t.escape, this.escapeValue = t.escapeValue === void 0 || t.escapeValue, this.useRawValueToEscape = t.useRawValueToEscape !== void 0 && t.useRawValueToEscape, this.prefix = t.prefix ? L(t.prefix) : t.prefixEscaped || "{{", this.suffix = t.suffix ? L(t.suffix) : t.suffixEscaped || "}}", this.formatSeparator = t.formatSeparator ? t.formatSeparator : t.formatSeparator || ",", this.unescapePrefix = t.unescapeSuffix ? "" : t.unescapePrefix || "-", this.unescapeSuffix = this.unescapePrefix ? "" : t.unescapeSuffix || "", this.nestingPrefix = t.nestingPrefix ? L(t.nestingPrefix) : t.nestingPrefixEscaped || L("$t("), this.nestingSuffix = t.nestingSuffix ? L(t.nestingSuffix) : t.nestingSuffixEscaped || L(")"), this.nestingOptionsSeparator = t.nestingOptionsSeparator ? t.nestingOptionsSeparator : t.nestingOptionsSeparator || ",", this.maxReplaces = t.maxReplaces ? t.maxReplaces : 1e3, this.alwaysFormat = t.alwaysFormat !== void 0 && t.alwaysFormat, this.resetRegExp();
				}
			},
			{
				key: "reset",
				value: function() {
					this.options && this.init(this.options);
				}
			},
			{
				key: "resetRegExp",
				value: function() {
					var e = `${this.prefix}(.+?)${this.suffix}`;
					this.regexp = new RegExp(e, "g");
					var t = `${this.prefix}${this.unescapePrefix}(.+?)${this.unescapeSuffix}${this.suffix}`;
					this.regexpUnescape = new RegExp(t, "g");
					var n = `${this.nestingPrefix}(.+?)${this.nestingSuffix}`;
					this.nestingRegexp = new RegExp(n, "g");
				}
			},
			{
				key: "interpolate",
				value: function(e, t, n, r) {
					var i = this, a, o, s, c = this.options && this.options.interpolation && this.options.interpolation.defaultVariables || {};
					function l(e) {
						return e.replace(/\$/g, "$$$$");
					}
					var u = function(e) {
						if (e.indexOf(i.formatSeparator) < 0) {
							var a = ce(t, c, e);
							return i.alwaysFormat ? i.format(a, void 0, n) : a;
						}
						var o = e.split(i.formatSeparator), s = o.shift().trim(), l = o.join(i.formatSeparator).trim();
						return i.format(ce(t, c, s), l, n, r);
					};
					this.resetRegExp();
					var d = r && r.missingInterpolationHandler || this.options.missingInterpolationHandler, f = r && r.interpolation && r.interpolation.skipOnVariables || this.options.interpolation.skipOnVariables;
					return [{
						regex: this.regexpUnescape,
						safeValue: function(e) {
							return l(e);
						}
					}, {
						regex: this.regexp,
						safeValue: function(e) {
							return i.escapeValue ? l(i.escape(e)) : l(e);
						}
					}].forEach(function(t) {
						for (s = 0; a = t.regex.exec(e);) {
							if (o = u(a[1].trim()), o === void 0) {
								if (typeof d == "function") {
									var n = d(e, a, r);
									o = typeof n == "string" ? n : "";
								} else if (f) {
									o = a[0];
									continue;
								} else i.logger.warn(`missed to pass in variable ${a[1]} for interpolating ${e}`), o = "";
							} else typeof o != "string" && !i.useRawValueToEscape && (o = ne(o));
							if (e = e.replace(a[0], t.safeValue(o)), t.regex.lastIndex = 0, s++, s >= i.maxReplaces) break;
						}
					}), e;
				}
			},
			{
				key: "nest",
				value: function(e, t) {
					var n = this, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}, i, a, o = b({}, r);
					o.applyPostProcessor = !1, delete o.defaultValue;
					function s(e, t) {
						var n = this.nestingOptionsSeparator;
						if (e.indexOf(n) < 0) return e;
						var r = e.split(RegExp(`${n}[ ]*{`)), i = `{${r[1]}`;
						e = r[0], i = this.interpolate(i, o), i = i.replace(/'/g, "\"");
						try {
							o = JSON.parse(i), t && (o = b({}, t, o));
						} catch (t) {
							return this.logger.warn(`failed parsing options string in nesting for key ${e}`, t), `${e}${n}${i}`;
						}
						return delete o.defaultValue, e;
					}
					for (; i = this.nestingRegexp.exec(e);) {
						var c = [], l = !1;
						if (i[0].includes(this.formatSeparator) && !/{.*}/.test(i[1])) {
							var u = i[1].split(this.formatSeparator).map(function(e) {
								return e.trim();
							});
							i[1] = u.shift(), c = u, l = !0;
						}
						if (a = t(s.call(this, i[1].trim(), o), o), a && i[0] === e && typeof a != "string") return a;
						typeof a != "string" && (a = ne(a)), a ||= (this.logger.warn(`missed to resolve ${i[1]} for nesting ${e}`), ""), l && (a = c.reduce(function(e, t) {
							return n.format(e, t, r.lng, r);
						}, a.trim())), e = e.replace(i[0], a), this.regexp.lastIndex = 0;
					}
					return e;
				}
			}
		]), e;
	}(), Oe = function(e) {
		P(t, e);
		function t(e, n, r) {
			var i, a = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : {};
			return S(this, t), i = O(this, A(t).call(this)), B && z.call(E(i)), i.backend = e, i.store = n, i.services = r, i.languageUtils = r.languageUtils, i.options = a, i.logger = R.create("backendConnector"), i.state = {}, i.queue = [], i.backend && i.backend.init && i.backend.init(r, a.backend, a), i;
		}
		return w(t, [
			{
				key: "queueLoad",
				value: function(e, t, n, r) {
					var i = this, a = [], o = [], s = [], c = [];
					return e.forEach(function(e) {
						var r = !0;
						t.forEach(function(t) {
							var s = `${e}|${t}`;
							!n.reload && i.store.hasResourceBundle(e, t) ? i.state[s] = 2 : i.state[s] < 0 || (i.state[s] === 1 ? o.indexOf(s) < 0 && o.push(s) : (i.state[s] = 1, r = !1, o.indexOf(s) < 0 && o.push(s), a.indexOf(s) < 0 && a.push(s), c.indexOf(t) < 0 && c.push(t)));
						}), r || s.push(e);
					}), (a.length || o.length) && this.queue.push({
						pending: o,
						loaded: {},
						errors: [],
						callback: r
					}), {
						toLoad: a,
						pending: o,
						toLoadLanguages: s,
						toLoadNamespaces: c
					};
				}
			},
			{
				key: "loaded",
				value: function(e, t, n) {
					var r = e.split("|"), i = r[0], a = r[1];
					t && this.emit("failedLoading", i, a, t), n && this.store.addResourceBundle(i, a, n), this.state[e] = t ? -1 : 2;
					var o = {};
					this.queue.forEach(function(n) {
						oe(n.loaded, [i], a), pe(n.pending, e), t && n.errors.push(t), n.pending.length === 0 && !n.done && (Object.keys(n.loaded).forEach(function(e) {
							o[e] || (o[e] = []), n.loaded[e].length && n.loaded[e].forEach(function(t) {
								o[e].indexOf(t) < 0 && o[e].push(t);
							});
						}), n.done = !0, n.errors.length ? n.callback(n.errors) : n.callback());
					}), this.emit("loaded", o), this.queue = this.queue.filter(function(e) {
						return !e.done;
					});
				}
			},
			{
				key: "read",
				value: function(e, t, n) {
					var r = this, i = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : 0, a = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : 350, o = arguments.length > 5 ? arguments[5] : void 0;
					return e.length ? this.backend[n](e, t, function(s, c) {
						if (s && c && i < 5) {
							setTimeout(function() {
								r.read.call(r, e, t, n, i + 1, a * 2, o);
							}, a);
							return;
						}
						o(s, c);
					}) : o(null, {});
				}
			},
			{
				key: "prepareLoading",
				value: function(e, t) {
					var n = this, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}, i = arguments.length > 3 ? arguments[3] : void 0;
					if (!this.backend) return this.logger.warn("No backend was added via i18next.use. Will not load resources."), i && i();
					typeof e == "string" && (e = this.languageUtils.toResolveHierarchy(e)), typeof t == "string" && (t = [t]);
					var a = this.queueLoad(e, t, r, i);
					if (!a.toLoad.length) return a.pending.length || i(), null;
					a.toLoad.forEach(function(e) {
						n.loadOne(e);
					});
				}
			},
			{
				key: "load",
				value: function(e, t, n) {
					this.prepareLoading(e, t, {}, n);
				}
			},
			{
				key: "reload",
				value: function(e, t, n) {
					this.prepareLoading(e, t, { reload: !0 }, n);
				}
			},
			{
				key: "loadOne",
				value: function(e) {
					var t = this, n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : "", r = e.split("|"), i = r[0], a = r[1];
					this.read(i, a, "read", void 0, void 0, function(r, o) {
						r && t.logger.warn(`${n}loading namespace ${a} for language ${i} failed`, r), !r && o && t.logger.log(`${n}loaded namespace ${a} for language ${i}`, o), t.loaded(e, r, o);
					});
				}
			},
			{
				key: "saveMissing",
				value: function(e, t, n, r, i) {
					var a = arguments.length > 5 && arguments[5] !== void 0 ? arguments[5] : {};
					if (this.services.utils && this.services.utils.hasLoadedNamespace && !this.services.utils.hasLoadedNamespace(t)) {
						this.logger.warn(`did not save key "${n}" as the namespace "${t}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!");
						return;
					}
					n != null && n !== "" && (this.backend && this.backend.create && this.backend.create(e, t, n, r, null, b({}, a, { isUpdate: i })), e && e[0] && this.store.addResource(e[0], t, n, r));
				}
			}
		]), t;
	}(z), ke = new (function(e) {
		P(t, e);
		function t() {
			var e, n = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {}, r = arguments.length > 1 ? arguments[1] : void 0;
			if (S(this, t), e = O(this, A(t).call(this)), B && z.call(E(e)), e.options = he(n), e.services = {}, e.logger = R, e.modules = { external: [] }, r && !e.isInitialized && !n.isClone) {
				if (!e.options.initImmediate) return e.init(n, r), O(e, E(e));
				setTimeout(function() {
					e.init(n, r);
				}, 0);
			}
			return e;
		}
		return w(t, [
			{
				key: "init",
				value: function() {
					var e = this, t = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {}, n = arguments.length > 1 ? arguments[1] : void 0;
					typeof t == "function" && (n = t, t = {}), t.whitelist && !t.supportedLngs && this.logger.deprecate("whitelist", "option \"whitelist\" will be renamed to \"supportedLngs\" in the next major - please make sure to rename this option asap."), t.nonExplicitWhitelist && !t.nonExplicitSupportedLngs && this.logger.deprecate("whitelist", "options \"nonExplicitWhitelist\" will be renamed to \"nonExplicitSupportedLngs\" in the next major - please make sure to rename this option asap."), this.options = b({}, me(), this.options, he(t)), this.format = this.options.interpolation.format, n ||= ge;
					function r(e) {
						return e ? typeof e == "function" ? new e() : e : null;
					}
					if (!this.options.isClone) {
						this.modules.logger ? R.init(r(this.modules.logger), this.options) : R.init(null, this.options);
						var i = new Ce(this.options);
						this.store = new ye(this.options.resources, this.options);
						var a = this.services;
						a.logger = R, a.resourceStore = this.store, a.languageUtils = i, a.pluralResolver = new Ee(i, {
							prepend: this.options.pluralSeparator,
							compatibilityJSON: this.options.compatibilityJSON,
							simplifyPluralSuffix: this.options.simplifyPluralSuffix
						}), a.interpolator = new De(this.options), a.utils = { hasLoadedNamespace: this.hasLoadedNamespace.bind(this) }, a.backendConnector = new Oe(r(this.modules.backend), a.resourceStore, a, this.options), a.backendConnector.on("*", function(t) {
							var n = [...arguments].slice(1);
							e.emit.apply(e, [t].concat(n));
						}), this.modules.languageDetector && (a.languageDetector = r(this.modules.languageDetector), a.languageDetector.init(a, this.options.detection, this.options)), this.modules.i18nFormat && (a.i18nFormat = r(this.modules.i18nFormat), a.i18nFormat.init && a.i18nFormat.init(this)), this.translator = new Se(this.services, this.options), this.translator.on("*", function(t) {
							var n = [...arguments].slice(1);
							e.emit.apply(e, [t].concat(n));
						}), this.modules.external.forEach(function(t) {
							t.init && t.init(e);
						});
					}
					if (this.options.fallbackLng && !this.services.languageDetector && !this.options.lng) {
						var o = this.services.languageUtils.getFallbackCodes(this.options.fallbackLng);
						o.length > 0 && o[0] !== "dev" && (this.options.lng = o[0]);
					}
					!this.services.languageDetector && !this.options.lng && this.logger.warn("init: no languageDetector is used and no lng is defined"), [
						"getResource",
						"hasResourceBundle",
						"getResourceBundle",
						"getDataByLanguage"
					].forEach(function(t) {
						e[t] = function() {
							var n;
							return (n = e.store)[t].apply(n, arguments);
						};
					}), [
						"addResource",
						"addResources",
						"addResourceBundle",
						"removeResourceBundle"
					].forEach(function(t) {
						e[t] = function() {
							var n;
							return (n = e.store)[t].apply(n, arguments), e;
						};
					});
					var s = I(), c = function() {
						var t = function(t, r) {
							e.isInitialized && e.logger.warn("init: i18next is already initialized. You should call init just once!"), e.isInitialized = !0, e.options.isClone || e.logger.log("initialized", e.options), e.emit("initialized", e.options), s.resolve(r), n(t, r);
						};
						if (e.languages && e.options.compatibilityAPI !== "v1" && !e.isInitialized) return t(null, e.t.bind(e));
						e.changeLanguage(e.options.lng, t);
					};
					return this.options.resources || !this.options.initImmediate ? c() : setTimeout(c, 0), s;
				}
			},
			{
				key: "loadResources",
				value: function(e) {
					var t = this, n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : ge, r = typeof e == "string" ? e : this.language;
					if (typeof e == "function" && (n = e), !this.options.resources || this.options.partialBundledLanguages) {
						if (r && r.toLowerCase() === "cimode") return n();
						var i = [], a = function(e) {
							e && t.services.languageUtils.toResolveHierarchy(e).forEach(function(e) {
								i.indexOf(e) < 0 && i.push(e);
							});
						};
						r ? a(r) : this.services.languageUtils.getFallbackCodes(this.options.fallbackLng).forEach(function(e) {
							return a(e);
						}), this.options.preload && this.options.preload.forEach(function(e) {
							return a(e);
						}), this.services.backendConnector.load(i, this.options.ns, n);
					} else n(null);
				}
			},
			{
				key: "reloadResources",
				value: function(e, t, n) {
					var r = I();
					return e ||= this.languages, t ||= this.options.ns, n ||= ge, this.services.backendConnector.reload(e, t, function(e) {
						r.resolve(), n(e);
					}), r;
				}
			},
			{
				key: "use",
				value: function(e) {
					if (!e) throw Error("You are passing an undefined module! Please check the object you are passing to i18next.use()");
					if (!e.type) throw Error("You are passing a wrong module! Please check the object you are passing to i18next.use()");
					return e.type === "backend" && (this.modules.backend = e), (e.type === "logger" || e.log && e.warn && e.error) && (this.modules.logger = e), e.type === "languageDetector" && (this.modules.languageDetector = e), e.type === "i18nFormat" && (this.modules.i18nFormat = e), e.type === "postProcessor" && be.addPostProcessor(e), e.type === "3rdParty" && this.modules.external.push(e), this;
				}
			},
			{
				key: "changeLanguage",
				value: function(e, t) {
					var n = this;
					this.isLanguageChangingTo = e;
					var r = I();
					this.emit("languageChanging", e);
					var i = function(e, i) {
						i ? (n.language = i, n.languages = n.services.languageUtils.toResolveHierarchy(i), n.translator.changeLanguage(i), n.isLanguageChangingTo = void 0, n.emit("languageChanged", i), n.logger.log("languageChanged", i)) : n.isLanguageChangingTo = void 0, r.resolve(function() {
							return n.t.apply(n, arguments);
						}), t && t(e, function() {
							return n.t.apply(n, arguments);
						});
					}, a = function(e) {
						var t = typeof e == "string" ? e : n.services.languageUtils.getBestMatchFromCodes(e);
						t && (n.language || (n.language = t, n.languages = n.services.languageUtils.toResolveHierarchy(t)), n.translator.language || n.translator.changeLanguage(t), n.services.languageDetector && n.services.languageDetector.cacheUserLanguage(t)), n.loadResources(t, function(e) {
							i(e, t);
						});
					};
					return !e && this.services.languageDetector && !this.services.languageDetector.async ? a(this.services.languageDetector.detect()) : !e && this.services.languageDetector && this.services.languageDetector.async ? this.services.languageDetector.detect(a) : a(e), r;
				}
			},
			{
				key: "getFixedT",
				value: function(e, t) {
					var n = this, r = function e(t, r) {
						var i;
						if (f(r) !== "object") {
							var a = [...arguments].slice(2);
							i = n.options.overloadTranslationOptionHandler([t, r].concat(a));
						} else i = b({}, r);
						return i.lng = i.lng || e.lng, i.lngs = i.lngs || e.lngs, i.ns = i.ns || e.ns, n.t(t, i);
					};
					return typeof e == "string" ? r.lng = e : r.lngs = e, r.ns = t, r;
				}
			},
			{
				key: "t",
				value: function() {
					var e;
					return this.translator && (e = this.translator).translate.apply(e, arguments);
				}
			},
			{
				key: "exists",
				value: function() {
					var e;
					return this.translator && (e = this.translator).exists.apply(e, arguments);
				}
			},
			{
				key: "setDefaultNamespace",
				value: function(e) {
					this.options.defaultNS = e;
				}
			},
			{
				key: "hasLoadedNamespace",
				value: function(e) {
					var t = this, n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
					if (!this.isInitialized) return this.logger.warn("hasLoadedNamespace: i18next was not initialized", this.languages), !1;
					if (!this.languages || !this.languages.length) return this.logger.warn("hasLoadedNamespace: i18n.languages were undefined or empty", this.languages), !1;
					var r = this.languages[0], i = this.options ? this.options.fallbackLng : !1, a = this.languages[this.languages.length - 1];
					if (r.toLowerCase() === "cimode") return !0;
					var o = function(e, n) {
						var r = t.services.backendConnector.state[`${e}|${n}`];
						return r === -1 || r === 2;
					};
					if (n.precheck) {
						var s = n.precheck(this, o);
						if (s !== void 0) return s;
					}
					return !!(this.hasResourceBundle(r, e) || !this.services.backendConnector.backend || o(r, e) && (!i || o(a, e)));
				}
			},
			{
				key: "loadNamespaces",
				value: function(e, t) {
					var n = this, r = I();
					return this.options.ns ? (typeof e == "string" && (e = [e]), e.forEach(function(e) {
						n.options.ns.indexOf(e) < 0 && n.options.ns.push(e);
					}), this.loadResources(function(e) {
						r.resolve(), t && t(e);
					}), r) : (t && t(), Promise.resolve());
				}
			},
			{
				key: "loadLanguages",
				value: function(e, t) {
					var n = I();
					typeof e == "string" && (e = [e]);
					var r = this.options.preload || [], i = e.filter(function(e) {
						return r.indexOf(e) < 0;
					});
					return i.length ? (this.options.preload = r.concat(i), this.loadResources(function(e) {
						n.resolve(), t && t(e);
					}), n) : (t && t(), Promise.resolve());
				}
			},
			{
				key: "dir",
				value: function(e) {
					return e ||= this.languages && this.languages.length > 0 ? this.languages[0] : this.language, e ? (/* @__PURE__ */ "ar.shu.sqr.ssh.xaa.yhd.yud.aao.abh.abv.acm.acq.acw.acx.acy.adf.ads.aeb.aec.afb.ajp.apc.apd.arb.arq.ars.ary.arz.auz.avl.ayh.ayl.ayn.ayp.bbz.pga.he.iw.ps.pbt.pbu.pst.prp.prd.ug.ur.ydd.yds.yih.ji.yi.hbo.men.xmn.fa.jpr.peo.pes.prs.dv.sam".split(".")).indexOf(this.services.languageUtils.getLanguagePartFromCode(e)) >= 0 ? "rtl" : "ltr" : "rtl";
				}
			},
			{
				key: "createInstance",
				value: function() {
					return new t(arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {}, arguments.length > 1 ? arguments[1] : void 0);
				}
			},
			{
				key: "cloneInstance",
				value: function() {
					var e = this, n = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {}, r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : ge, i = b({}, this.options, n, { isClone: !0 }), a = new t(i);
					return [
						"store",
						"services",
						"language"
					].forEach(function(t) {
						a[t] = e[t];
					}), a.services = b({}, this.services), a.services.utils = { hasLoadedNamespace: a.hasLoadedNamespace.bind(a) }, a.translator = new Se(a.services, a.options), a.translator.on("*", function(e) {
						var t = [...arguments].slice(1);
						a.emit.apply(a, [e].concat(t));
					}), a.init(i, r), a.translator.options = a.options, a.translator.backendConnector.services.utils = { hasLoadedNamespace: a.hasLoadedNamespace.bind(a) }, a;
				}
			}
		]), t;
	}(z))();
}));
function je(e, t) {
	if (typeof t != "function" && t !== null) throw TypeError("Class extends value " + String(t) + " is not a constructor or null");
	Pe(e, t);
	function n() {
		this.constructor = e;
	}
	e.prototype = t === null ? Object.create(t) : (n.prototype = t.prototype, new n());
}
function Me(e, t) {
	var n = {};
	for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
	if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
	return n;
}
function Ne(e, t, n) {
	if (n || arguments.length === 2) for (var r = 0, i = t.length, a; r < i; r++) (a || !(r in t)) && (a ||= Array.prototype.slice.call(t, 0, r), a[r] = t[r]);
	return e.concat(a || Array.prototype.slice.call(t));
}
var Pe, V, H = o((() => {
	Pe = function(e, t) {
		return Pe = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e, t) {
			e.__proto__ = t;
		} || function(e, t) {
			for (var n in t) Object.prototype.hasOwnProperty.call(t, n) && (e[n] = t[n]);
		}, Pe(e, t);
	}, V = function() {
		return V = Object.assign || function(e) {
			for (var t, n = 1, r = arguments.length; n < r; n++) for (var i in t = arguments[n], t) Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
			return e;
		}, V.apply(this, arguments);
	};
})), U, Fe = o((() => {
	(function(e) {
		e[e.EXPECT_ARGUMENT_CLOSING_BRACE = 1] = "EXPECT_ARGUMENT_CLOSING_BRACE", e[e.EMPTY_ARGUMENT = 2] = "EMPTY_ARGUMENT", e[e.MALFORMED_ARGUMENT = 3] = "MALFORMED_ARGUMENT", e[e.EXPECT_ARGUMENT_TYPE = 4] = "EXPECT_ARGUMENT_TYPE", e[e.INVALID_ARGUMENT_TYPE = 5] = "INVALID_ARGUMENT_TYPE", e[e.EXPECT_ARGUMENT_STYLE = 6] = "EXPECT_ARGUMENT_STYLE", e[e.INVALID_NUMBER_SKELETON = 7] = "INVALID_NUMBER_SKELETON", e[e.INVALID_DATE_TIME_SKELETON = 8] = "INVALID_DATE_TIME_SKELETON", e[e.EXPECT_NUMBER_SKELETON = 9] = "EXPECT_NUMBER_SKELETON", e[e.EXPECT_DATE_TIME_SKELETON = 10] = "EXPECT_DATE_TIME_SKELETON", e[e.UNCLOSED_QUOTE_IN_ARGUMENT_STYLE = 11] = "UNCLOSED_QUOTE_IN_ARGUMENT_STYLE", e[e.EXPECT_SELECT_ARGUMENT_OPTIONS = 12] = "EXPECT_SELECT_ARGUMENT_OPTIONS", e[e.EXPECT_PLURAL_ARGUMENT_OFFSET_VALUE = 13] = "EXPECT_PLURAL_ARGUMENT_OFFSET_VALUE", e[e.INVALID_PLURAL_ARGUMENT_OFFSET_VALUE = 14] = "INVALID_PLURAL_ARGUMENT_OFFSET_VALUE", e[e.EXPECT_SELECT_ARGUMENT_SELECTOR = 15] = "EXPECT_SELECT_ARGUMENT_SELECTOR", e[e.EXPECT_PLURAL_ARGUMENT_SELECTOR = 16] = "EXPECT_PLURAL_ARGUMENT_SELECTOR", e[e.EXPECT_SELECT_ARGUMENT_SELECTOR_FRAGMENT = 17] = "EXPECT_SELECT_ARGUMENT_SELECTOR_FRAGMENT", e[e.EXPECT_PLURAL_ARGUMENT_SELECTOR_FRAGMENT = 18] = "EXPECT_PLURAL_ARGUMENT_SELECTOR_FRAGMENT", e[e.INVALID_PLURAL_ARGUMENT_SELECTOR = 19] = "INVALID_PLURAL_ARGUMENT_SELECTOR", e[e.DUPLICATE_PLURAL_ARGUMENT_SELECTOR = 20] = "DUPLICATE_PLURAL_ARGUMENT_SELECTOR", e[e.DUPLICATE_SELECT_ARGUMENT_SELECTOR = 21] = "DUPLICATE_SELECT_ARGUMENT_SELECTOR", e[e.MISSING_OTHER_CLAUSE = 22] = "MISSING_OTHER_CLAUSE", e[e.INVALID_TAG = 23] = "INVALID_TAG", e[e.INVALID_TAG_NAME = 25] = "INVALID_TAG_NAME", e[e.UNMATCHED_CLOSING_TAG = 26] = "UNMATCHED_CLOSING_TAG", e[e.UNCLOSED_TAG = 27] = "UNCLOSED_TAG";
	})(U ||= {});
}));
function Ie(e) {
	return e.type === W.literal;
}
function Le(e) {
	return e.type === W.argument;
}
function Re(e) {
	return e.type === W.number;
}
function ze(e) {
	return e.type === W.date;
}
function Be(e) {
	return e.type === W.time;
}
function Ve(e) {
	return e.type === W.select;
}
function He(e) {
	return e.type === W.plural;
}
function Ue(e) {
	return e.type === W.pound;
}
function We(e) {
	return e.type === W.tag;
}
function Ge(e) {
	return !!(e && typeof e == "object" && e.type === G.number);
}
function Ke(e) {
	return !!(e && typeof e == "object" && e.type === G.dateTime);
}
var W, G, qe = o((() => {
	(function(e) {
		e[e.literal = 0] = "literal", e[e.argument = 1] = "argument", e[e.number = 2] = "number", e[e.date = 3] = "date", e[e.time = 4] = "time", e[e.select = 5] = "select", e[e.plural = 6] = "plural", e[e.pound = 7] = "pound", e[e.tag = 8] = "tag";
	})(W ||= {}), (function(e) {
		e[e.number = 0] = "number", e[e.dateTime = 1] = "dateTime";
	})(G ||= {});
})), Je, Ye = o((() => {
	Je = /[ \xA0\u1680\u2000-\u200A\u202F\u205F\u3000]/;
}));
function Xe(e) {
	var t = {};
	return e.replace(Ze, function(e) {
		var n = e.length;
		switch (e[0]) {
			case "G":
				t.era = n === 4 ? "long" : n === 5 ? "narrow" : "short";
				break;
			case "y":
				t.year = n === 2 ? "2-digit" : "numeric";
				break;
			case "Y":
			case "u":
			case "U":
			case "r": throw RangeError("`Y/u/U/r` (year) patterns are not supported, use `y` instead");
			case "q":
			case "Q": throw RangeError("`q/Q` (quarter) patterns are not supported");
			case "M":
			case "L":
				t.month = [
					"numeric",
					"2-digit",
					"short",
					"long",
					"narrow"
				][n - 1];
				break;
			case "w":
			case "W": throw RangeError("`w/W` (week) patterns are not supported");
			case "d":
				t.day = ["numeric", "2-digit"][n - 1];
				break;
			case "D":
			case "F":
			case "g": throw RangeError("`D/F/g` (day) patterns are not supported, use `d` instead");
			case "E":
				t.weekday = n === 4 ? "short" : n === 5 ? "narrow" : "short";
				break;
			case "e":
				if (n < 4) throw RangeError("`e..eee` (weekday) patterns are not supported");
				t.weekday = [
					"short",
					"long",
					"narrow",
					"short"
				][n - 4];
				break;
			case "c":
				if (n < 4) throw RangeError("`c..ccc` (weekday) patterns are not supported");
				t.weekday = [
					"short",
					"long",
					"narrow",
					"short"
				][n - 4];
				break;
			case "a":
				t.hour12 = !0;
				break;
			case "b":
			case "B": throw RangeError("`b/B` (period) patterns are not supported, use `a` instead");
			case "h":
				t.hourCycle = "h12", t.hour = ["numeric", "2-digit"][n - 1];
				break;
			case "H":
				t.hourCycle = "h23", t.hour = ["numeric", "2-digit"][n - 1];
				break;
			case "K":
				t.hourCycle = "h11", t.hour = ["numeric", "2-digit"][n - 1];
				break;
			case "k":
				t.hourCycle = "h24", t.hour = ["numeric", "2-digit"][n - 1];
				break;
			case "j":
			case "J":
			case "C": throw RangeError("`j/J/C` (hour) patterns are not supported, use `h/H/K/k` instead");
			case "m":
				t.minute = ["numeric", "2-digit"][n - 1];
				break;
			case "s":
				t.second = ["numeric", "2-digit"][n - 1];
				break;
			case "S":
			case "A": throw RangeError("`S/A` (second) patterns are not supported, use `s` instead");
			case "z":
				t.timeZoneName = n < 4 ? "short" : "long";
				break;
			case "Z":
			case "O":
			case "v":
			case "V":
			case "X":
			case "x": throw RangeError("`Z/O/v/V/X/x` (timeZone) patterns are not supported, use `z` instead");
		}
		return "";
	}), t;
}
var Ze, Qe = o((() => {
	Ze = /(?:[Eec]{1,6}|G{1,5}|[Qq]{1,5}|(?:[yYur]+|U{1,5})|[ML]{1,5}|d{1,2}|D{1,3}|F{1}|[abB]{1,5}|[hkHK]{1,2}|w{1,2}|W{1}|m{1,2}|s{1,2}|[zZOvVxX]{1,4})(?=([^']*'[^']*')*[^']*$)/g;
})), $e, et = o((() => {
	$e = /[\t-\r \x85\u200E\u200F\u2028\u2029]/i;
}));
function tt(e) {
	if (e.length === 0) throw Error("Number skeleton cannot be empty");
	for (var t = e.split($e).filter(function(e) {
		return e.length > 0;
	}), n = [], r = 0, i = t; r < i.length; r++) {
		var a = i[r].split("/");
		if (a.length === 0) throw Error("Invalid number skeleton");
		for (var o = a[0], s = a.slice(1), c = 0, l = s; c < l.length; c++) if (l[c].length === 0) throw Error("Invalid number skeleton");
		n.push({
			stem: o,
			options: s
		});
	}
	return n;
}
function nt(e) {
	return e.replace(/^(.*?)-/, "");
}
function rt(e) {
	var t = {};
	return e[e.length - 1] === "r" ? t.roundingPriority = "morePrecision" : e[e.length - 1] === "s" && (t.roundingPriority = "lessPrecision"), e.replace(lt, function(e, n, r) {
		return typeof r == "string" ? r === "+" ? t.minimumSignificantDigits = n.length : n[0] === "#" ? t.maximumSignificantDigits = n.length : (t.minimumSignificantDigits = n.length, t.maximumSignificantDigits = n.length + (typeof r == "string" ? r.length : 0)) : (t.minimumSignificantDigits = n.length, t.maximumSignificantDigits = n.length), "";
	}), t;
}
function it(e) {
	switch (e) {
		case "sign-auto": return { signDisplay: "auto" };
		case "sign-accounting":
		case "()": return { currencySign: "accounting" };
		case "sign-always":
		case "+!": return { signDisplay: "always" };
		case "sign-accounting-always":
		case "()!": return {
			signDisplay: "always",
			currencySign: "accounting"
		};
		case "sign-except-zero":
		case "+?": return { signDisplay: "exceptZero" };
		case "sign-accounting-except-zero":
		case "()?": return {
			signDisplay: "exceptZero",
			currencySign: "accounting"
		};
		case "sign-never":
		case "+_": return { signDisplay: "never" };
	}
}
function at(e) {
	var t;
	if (e[0] === "E" && e[1] === "E" ? (t = { notation: "engineering" }, e = e.slice(2)) : e[0] === "E" && (t = { notation: "scientific" }, e = e.slice(1)), t) {
		var n = e.slice(0, 2);
		if (n === "+!" ? (t.signDisplay = "always", e = e.slice(2)) : n === "+?" && (t.signDisplay = "exceptZero", e = e.slice(2)), !dt.test(e)) throw Error("Malformed concise eng/scientific notation");
		t.minimumIntegerDigits = e.length;
	}
	return t;
}
function ot(e) {
	return it(e) || {};
}
function st(e) {
	for (var t = {}, n = 0, r = e; n < r.length; n++) {
		var i = r[n];
		switch (i.stem) {
			case "percent":
			case "%":
				t.style = "percent";
				continue;
			case "%x100":
				t.style = "percent", t.scale = 100;
				continue;
			case "currency":
				t.style = "currency", t.currency = i.options[0];
				continue;
			case "group-off":
			case ",_":
				t.useGrouping = !1;
				continue;
			case "precision-integer":
			case ".":
				t.maximumFractionDigits = 0;
				continue;
			case "measure-unit":
			case "unit":
				t.style = "unit", t.unit = nt(i.options[0]);
				continue;
			case "compact-short":
			case "K":
				t.notation = "compact", t.compactDisplay = "short";
				continue;
			case "compact-long":
			case "KK":
				t.notation = "compact", t.compactDisplay = "long";
				continue;
			case "scientific":
				t = V(V(V({}, t), { notation: "scientific" }), i.options.reduce(function(e, t) {
					return V(V({}, e), ot(t));
				}, {}));
				continue;
			case "engineering":
				t = V(V(V({}, t), { notation: "engineering" }), i.options.reduce(function(e, t) {
					return V(V({}, e), ot(t));
				}, {}));
				continue;
			case "notation-simple":
				t.notation = "standard";
				continue;
			case "unit-width-narrow":
				t.currencyDisplay = "narrowSymbol", t.unitDisplay = "narrow";
				continue;
			case "unit-width-short":
				t.currencyDisplay = "code", t.unitDisplay = "short";
				continue;
			case "unit-width-full-name":
				t.currencyDisplay = "name", t.unitDisplay = "long";
				continue;
			case "unit-width-iso-code":
				t.currencyDisplay = "symbol";
				continue;
			case "scale":
				t.scale = parseFloat(i.options[0]);
				continue;
			case "integer-width":
				if (i.options.length > 1) throw RangeError("integer-width stems only accept a single optional option");
				i.options[0].replace(ut, function(e, n, r, i, a, o) {
					if (n) t.minimumIntegerDigits = r.length;
					else if (i && a) throw Error("We currently do not support maximum integer digits");
					else if (o) throw Error("We currently do not support exact integer digits");
					return "";
				});
				continue;
		}
		if (dt.test(i.stem)) {
			t.minimumIntegerDigits = i.stem.length;
			continue;
		}
		if (ct.test(i.stem)) {
			if (i.options.length > 1) throw RangeError("Fraction-precision stems only accept a single optional option");
			i.stem.replace(ct, function(e, n, r, i, a, o) {
				return r === "*" ? t.minimumFractionDigits = n.length : i && i[0] === "#" ? t.maximumFractionDigits = i.length : a && o ? (t.minimumFractionDigits = a.length, t.maximumFractionDigits = a.length + o.length) : (t.minimumFractionDigits = n.length, t.maximumFractionDigits = n.length), "";
			});
			var a = i.options[0];
			a === "w" ? t = V(V({}, t), { trailingZeroDisplay: "stripIfInteger" }) : a && (t = V(V({}, t), rt(a)));
			continue;
		}
		if (lt.test(i.stem)) {
			t = V(V({}, t), rt(i.stem));
			continue;
		}
		var o = it(i.stem);
		o && (t = V(V({}, t), o));
		var s = at(i.stem);
		s && (t = V(V({}, t), s));
	}
	return t;
}
var ct, lt, ut, dt, ft = o((() => {
	H(), et(), ct = /^\.(?:(0+)(\*)?|(#+)|(0+)(#+))$/g, lt = /^(@+)?(\+|#+)?[rs]?$/g, ut = /(\*)(0+)|(#+)(0+)|(0+)/g, dt = /^(0+)$/;
})), pt = o((() => {
	Qe(), ft();
})), mt, ht = o((() => {
	mt = {
		"001": ["H", "h"],
		AC: [
			"H",
			"h",
			"hb",
			"hB"
		],
		AD: ["H", "hB"],
		AE: [
			"h",
			"hB",
			"hb",
			"H"
		],
		AF: [
			"H",
			"hb",
			"hB",
			"h"
		],
		AG: [
			"h",
			"hb",
			"H",
			"hB"
		],
		AI: [
			"H",
			"h",
			"hb",
			"hB"
		],
		AL: [
			"h",
			"H",
			"hB"
		],
		AM: ["H", "hB"],
		AO: ["H", "hB"],
		AR: [
			"H",
			"h",
			"hB",
			"hb"
		],
		AS: ["h", "H"],
		AT: ["H", "hB"],
		AU: [
			"h",
			"hb",
			"H",
			"hB"
		],
		AW: ["H", "hB"],
		AX: ["H"],
		AZ: [
			"H",
			"hB",
			"h"
		],
		BA: [
			"H",
			"hB",
			"h"
		],
		BB: [
			"h",
			"hb",
			"H",
			"hB"
		],
		BD: [
			"h",
			"hB",
			"H"
		],
		BE: ["H", "hB"],
		BF: ["H", "hB"],
		BG: [
			"H",
			"hB",
			"h"
		],
		BH: [
			"h",
			"hB",
			"hb",
			"H"
		],
		BJ: ["H", "hB"],
		BL: ["H", "hB"],
		BM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		BN: [
			"hb",
			"hB",
			"h",
			"H"
		],
		BO: [
			"H",
			"hB",
			"h",
			"hb"
		],
		BQ: ["H"],
		BR: ["H", "hB"],
		BS: [
			"h",
			"hb",
			"H",
			"hB"
		],
		BT: ["h", "H"],
		BW: [
			"H",
			"h",
			"hb",
			"hB"
		],
		BZ: [
			"H",
			"h",
			"hb",
			"hB"
		],
		CA: [
			"h",
			"hb",
			"H",
			"hB"
		],
		CC: [
			"H",
			"h",
			"hb",
			"hB"
		],
		CD: ["hB", "H"],
		CF: [
			"H",
			"h",
			"hB"
		],
		CG: ["H", "hB"],
		CH: [
			"H",
			"hB",
			"h"
		],
		CI: ["H", "hB"],
		CK: [
			"H",
			"h",
			"hb",
			"hB"
		],
		CL: [
			"H",
			"h",
			"hB",
			"hb"
		],
		CM: [
			"H",
			"h",
			"hB"
		],
		CN: [
			"H",
			"hB",
			"hb",
			"h"
		],
		CO: [
			"h",
			"H",
			"hB",
			"hb"
		],
		CP: ["H"],
		CR: [
			"H",
			"h",
			"hB",
			"hb"
		],
		CU: [
			"H",
			"h",
			"hB",
			"hb"
		],
		CV: ["H", "hB"],
		CX: [
			"H",
			"h",
			"hb",
			"hB"
		],
		CY: [
			"h",
			"H",
			"hb",
			"hB"
		],
		CZ: ["H"],
		DE: ["H", "hB"],
		DG: [
			"H",
			"h",
			"hb",
			"hB"
		],
		DJ: ["h", "H"],
		DK: ["H"],
		DM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		DO: [
			"h",
			"H",
			"hB",
			"hb"
		],
		DZ: [
			"h",
			"hB",
			"hb",
			"H"
		],
		EA: [
			"H",
			"h",
			"hB",
			"hb"
		],
		EC: [
			"H",
			"hB",
			"h",
			"hb"
		],
		EE: ["H", "hB"],
		EG: [
			"h",
			"hB",
			"hb",
			"H"
		],
		EH: [
			"h",
			"hB",
			"hb",
			"H"
		],
		ER: ["h", "H"],
		ES: [
			"H",
			"hB",
			"h",
			"hb"
		],
		ET: [
			"hB",
			"hb",
			"h",
			"H"
		],
		FI: ["H"],
		FJ: [
			"h",
			"hb",
			"H",
			"hB"
		],
		FK: [
			"H",
			"h",
			"hb",
			"hB"
		],
		FM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		FR: ["H", "hB"],
		GA: ["H", "hB"],
		GB: [
			"H",
			"h",
			"hb",
			"hB"
		],
		GD: [
			"h",
			"hb",
			"H",
			"hB"
		],
		GE: [
			"H",
			"hB",
			"h"
		],
		GF: ["H", "hB"],
		GG: [
			"H",
			"h",
			"hb",
			"hB"
		],
		GH: ["h", "H"],
		GI: [
			"H",
			"h",
			"hb",
			"hB"
		],
		GM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		GN: ["H", "hB"],
		GP: ["H", "hB"],
		GQ: [
			"H",
			"hB",
			"h",
			"hb"
		],
		GR: [
			"h",
			"H",
			"hb",
			"hB"
		],
		GT: [
			"H",
			"h",
			"hB",
			"hb"
		],
		GU: [
			"h",
			"hb",
			"H",
			"hB"
		],
		GW: ["H", "hB"],
		GY: [
			"h",
			"hb",
			"H",
			"hB"
		],
		HK: [
			"h",
			"hB",
			"hb",
			"H"
		],
		HN: [
			"H",
			"h",
			"hB",
			"hb"
		],
		HR: ["H", "hB"],
		IC: [
			"H",
			"h",
			"hB",
			"hb"
		],
		ID: ["H"],
		IE: [
			"H",
			"h",
			"hb",
			"hB"
		],
		IL: ["H", "hB"],
		IM: [
			"H",
			"h",
			"hb",
			"hB"
		],
		IN: ["h", "H"],
		IO: [
			"H",
			"h",
			"hb",
			"hB"
		],
		IQ: [
			"h",
			"hB",
			"hb",
			"H"
		],
		IR: ["hB", "H"],
		IS: ["H"],
		IT: ["H", "hB"],
		JE: [
			"H",
			"h",
			"hb",
			"hB"
		],
		JM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		JO: [
			"h",
			"hB",
			"hb",
			"H"
		],
		JP: [
			"H",
			"h",
			"K"
		],
		KE: [
			"hB",
			"hb",
			"H",
			"h"
		],
		KG: [
			"H",
			"h",
			"hB",
			"hb"
		],
		KH: [
			"hB",
			"h",
			"H",
			"hb"
		],
		KI: [
			"h",
			"hb",
			"H",
			"hB"
		],
		KM: [
			"H",
			"h",
			"hB",
			"hb"
		],
		KN: [
			"h",
			"hb",
			"H",
			"hB"
		],
		KP: [
			"h",
			"H",
			"hB",
			"hb"
		],
		KR: [
			"h",
			"H",
			"hB",
			"hb"
		],
		KW: [
			"h",
			"hB",
			"hb",
			"H"
		],
		KY: [
			"h",
			"hb",
			"H",
			"hB"
		],
		KZ: ["H", "hB"],
		LA: [
			"H",
			"hb",
			"hB",
			"h"
		],
		LB: [
			"h",
			"hB",
			"hb",
			"H"
		],
		LC: [
			"h",
			"hb",
			"H",
			"hB"
		],
		LI: [
			"H",
			"hB",
			"h"
		],
		LK: [
			"H",
			"h",
			"hB",
			"hb"
		],
		LR: [
			"h",
			"hb",
			"H",
			"hB"
		],
		LS: ["h", "H"],
		LT: [
			"H",
			"h",
			"hb",
			"hB"
		],
		LU: [
			"H",
			"h",
			"hB"
		],
		LV: [
			"H",
			"hB",
			"hb",
			"h"
		],
		LY: [
			"h",
			"hB",
			"hb",
			"H"
		],
		MA: [
			"H",
			"h",
			"hB",
			"hb"
		],
		MC: ["H", "hB"],
		MD: ["H", "hB"],
		ME: [
			"H",
			"hB",
			"h"
		],
		MF: ["H", "hB"],
		MH: [
			"h",
			"hb",
			"H",
			"hB"
		],
		MK: [
			"H",
			"h",
			"hb",
			"hB"
		],
		ML: ["H"],
		MM: [
			"hB",
			"hb",
			"H",
			"h"
		],
		MN: [
			"H",
			"h",
			"hb",
			"hB"
		],
		MO: [
			"h",
			"hB",
			"hb",
			"H"
		],
		MP: [
			"h",
			"hb",
			"H",
			"hB"
		],
		MQ: ["H", "hB"],
		MR: [
			"h",
			"hB",
			"hb",
			"H"
		],
		MS: [
			"H",
			"h",
			"hb",
			"hB"
		],
		MW: [
			"h",
			"hb",
			"H",
			"hB"
		],
		MX: [
			"H",
			"h",
			"hB",
			"hb"
		],
		MY: [
			"hb",
			"hB",
			"h",
			"H"
		],
		MZ: ["H", "hB"],
		NA: [
			"h",
			"H",
			"hB",
			"hb"
		],
		NC: ["H", "hB"],
		NE: ["H"],
		NF: [
			"H",
			"h",
			"hb",
			"hB"
		],
		NG: [
			"H",
			"h",
			"hb",
			"hB"
		],
		NI: [
			"H",
			"h",
			"hB",
			"hb"
		],
		NL: ["H", "hB"],
		NP: [
			"H",
			"h",
			"hB"
		],
		NR: [
			"H",
			"h",
			"hb",
			"hB"
		],
		NU: [
			"H",
			"h",
			"hb",
			"hB"
		],
		NZ: [
			"h",
			"hb",
			"H",
			"hB"
		],
		OM: [
			"h",
			"hB",
			"hb",
			"H"
		],
		PA: [
			"h",
			"H",
			"hB",
			"hb"
		],
		PE: [
			"H",
			"hB",
			"h",
			"hb"
		],
		PF: [
			"H",
			"h",
			"hB"
		],
		PG: ["h", "H"],
		PH: [
			"h",
			"hB",
			"hb",
			"H"
		],
		PK: [
			"h",
			"hB",
			"H"
		],
		PM: ["H", "hB"],
		PN: [
			"H",
			"h",
			"hb",
			"hB"
		],
		PR: [
			"h",
			"H",
			"hB",
			"hb"
		],
		PS: [
			"h",
			"hB",
			"hb",
			"H"
		],
		PT: ["H", "hB"],
		PW: ["h", "H"],
		PY: [
			"H",
			"h",
			"hB",
			"hb"
		],
		QA: [
			"h",
			"hB",
			"hb",
			"H"
		],
		RE: ["H", "hB"],
		RO: ["H", "hB"],
		RS: [
			"H",
			"hB",
			"h"
		],
		RU: ["H"],
		SA: [
			"h",
			"hB",
			"hb",
			"H"
		],
		SB: [
			"h",
			"hb",
			"H",
			"hB"
		],
		SC: [
			"H",
			"h",
			"hB"
		],
		SD: [
			"h",
			"hB",
			"hb",
			"H"
		],
		SE: ["H"],
		SG: [
			"h",
			"hb",
			"H",
			"hB"
		],
		SH: [
			"H",
			"h",
			"hb",
			"hB"
		],
		SI: ["H", "hB"],
		SJ: ["H"],
		SK: ["H"],
		SL: [
			"h",
			"hb",
			"H",
			"hB"
		],
		SM: [
			"H",
			"h",
			"hB"
		],
		SN: [
			"H",
			"h",
			"hB"
		],
		SO: ["h", "H"],
		SR: ["H", "hB"],
		SS: [
			"h",
			"hb",
			"H",
			"hB"
		],
		ST: ["H", "hB"],
		SV: [
			"H",
			"h",
			"hB",
			"hb"
		],
		SX: [
			"H",
			"h",
			"hb",
			"hB"
		],
		SY: [
			"h",
			"hB",
			"hb",
			"H"
		],
		SZ: [
			"h",
			"hb",
			"H",
			"hB"
		],
		TA: [
			"H",
			"h",
			"hb",
			"hB"
		],
		TC: [
			"h",
			"hb",
			"H",
			"hB"
		],
		TD: [
			"h",
			"H",
			"hB"
		],
		TF: [
			"H",
			"h",
			"hB"
		],
		TG: ["H", "hB"],
		TL: [
			"H",
			"hB",
			"hb",
			"h"
		],
		TN: [
			"h",
			"hB",
			"hb",
			"H"
		],
		TO: ["h", "H"],
		TR: ["H", "hB"],
		TT: [
			"h",
			"hb",
			"H",
			"hB"
		],
		TW: [
			"hB",
			"hb",
			"h",
			"H"
		],
		TZ: [
			"hB",
			"hb",
			"H",
			"h"
		],
		UA: [
			"H",
			"hB",
			"h"
		],
		UG: [
			"hB",
			"hb",
			"H",
			"h"
		],
		UM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		US: [
			"h",
			"hb",
			"H",
			"hB"
		],
		UY: [
			"H",
			"h",
			"hB",
			"hb"
		],
		UZ: [
			"H",
			"hB",
			"h"
		],
		VA: [
			"H",
			"h",
			"hB"
		],
		VC: [
			"h",
			"hb",
			"H",
			"hB"
		],
		VE: [
			"h",
			"H",
			"hB",
			"hb"
		],
		VG: [
			"h",
			"hb",
			"H",
			"hB"
		],
		VI: [
			"h",
			"hb",
			"H",
			"hB"
		],
		VU: ["h", "H"],
		WF: ["H", "hB"],
		WS: ["h", "H"],
		XK: [
			"H",
			"hB",
			"h"
		],
		YE: [
			"h",
			"hB",
			"hb",
			"H"
		],
		YT: ["H", "hB"],
		ZA: [
			"H",
			"h",
			"hb",
			"hB"
		],
		ZM: [
			"h",
			"hb",
			"H",
			"hB"
		],
		"af-ZA": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"ar-001": [
			"h",
			"hB",
			"hb",
			"H"
		],
		"ca-ES": [
			"H",
			"h",
			"hB"
		],
		"en-001": [
			"h",
			"hb",
			"H",
			"hB"
		],
		"es-BO": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"es-BR": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"es-EC": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"es-ES": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"es-GQ": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"es-PE": [
			"H",
			"h",
			"hB",
			"hb"
		],
		"fr-CA": [
			"H",
			"h",
			"hB"
		],
		"gl-ES": [
			"H",
			"h",
			"hB"
		],
		"gu-IN": [
			"hB",
			"hb",
			"h",
			"H"
		],
		"hi-IN": [
			"hB",
			"h",
			"H"
		],
		"it-CH": [
			"H",
			"h",
			"hB"
		],
		"it-IT": [
			"H",
			"h",
			"hB"
		],
		"kn-IN": [
			"hB",
			"h",
			"H"
		],
		"ml-IN": [
			"hB",
			"h",
			"H"
		],
		"mr-IN": [
			"hB",
			"hb",
			"h",
			"H"
		],
		"pa-IN": [
			"hB",
			"hb",
			"h",
			"H"
		],
		"ta-IN": [
			"hB",
			"h",
			"hb",
			"H"
		],
		"te-IN": [
			"hB",
			"h",
			"H"
		],
		"zu-ZA": [
			"H",
			"hB",
			"hb",
			"h"
		]
	};
}));
function gt(e, t) {
	for (var n = "", r = 0; r < e.length; r++) {
		var i = e.charAt(r);
		if (i === "j") {
			for (var a = 0; r + 1 < e.length && e.charAt(r + 1) === i;) a++, r++;
			var o = 1 + (a & 1), s = a < 2 ? 1 : 3 + (a >> 1), c = "a", l = _t(t);
			for ((l == "H" || l == "k") && (s = 0); s-- > 0;) n += c;
			for (; o-- > 0;) n = l + n;
		} else n += i === "J" ? "H" : i;
	}
	return n;
}
function _t(e) {
	var t = e.hourCycle;
	if (t === void 0 && e.hourCycles && e.hourCycles.length && (t = e.hourCycles[0]), t) switch (t) {
		case "h24": return "k";
		case "h23": return "H";
		case "h12": return "h";
		case "h11": return "K";
		default: throw Error("Invalid hourCycle");
	}
	var n = e.language, r;
	return n !== "root" && (r = e.maximize().region), (mt[r || ""] || mt[n || ""] || mt[`${n}-001`] || mt["001"])[0];
}
var vt = o((() => {
	ht();
}));
function K(e, t) {
	return {
		start: e,
		end: t
	};
}
function yt(e, t) {
	return new RegExp(e, t);
}
function bt(e) {
	return e >= 97 && e <= 122 || e >= 65 && e <= 90;
}
function xt(e) {
	return bt(e) || e === 47;
}
function St(e) {
	return e === 45 || e === 46 || e >= 48 && e <= 57 || e === 95 || e >= 97 && e <= 122 || e >= 65 && e <= 90 || e == 183 || e >= 192 && e <= 214 || e >= 216 && e <= 246 || e >= 248 && e <= 893 || e >= 895 && e <= 8191 || e >= 8204 && e <= 8205 || e >= 8255 && e <= 8256 || e >= 8304 && e <= 8591 || e >= 11264 && e <= 12271 || e >= 12289 && e <= 55295 || e >= 63744 && e <= 64975 || e >= 65008 && e <= 65533 || e >= 65536 && e <= 983039;
}
function Ct(e) {
	return e >= 9 && e <= 13 || e === 32 || e === 133 || e >= 8206 && e <= 8207 || e === 8232 || e === 8233;
}
function wt(e) {
	return e >= 33 && e <= 35 || e === 36 || e >= 37 && e <= 39 || e === 40 || e === 41 || e === 42 || e === 43 || e === 44 || e === 45 || e >= 46 && e <= 47 || e >= 58 && e <= 59 || e >= 60 && e <= 62 || e >= 63 && e <= 64 || e === 91 || e === 92 || e === 93 || e === 94 || e === 96 || e === 123 || e === 124 || e === 125 || e === 126 || e === 161 || e >= 162 && e <= 165 || e === 166 || e === 167 || e === 169 || e === 171 || e === 172 || e === 174 || e === 176 || e === 177 || e === 182 || e === 187 || e === 191 || e === 215 || e === 247 || e >= 8208 && e <= 8213 || e >= 8214 && e <= 8215 || e === 8216 || e === 8217 || e === 8218 || e >= 8219 && e <= 8220 || e === 8221 || e === 8222 || e === 8223 || e >= 8224 && e <= 8231 || e >= 8240 && e <= 8248 || e === 8249 || e === 8250 || e >= 8251 && e <= 8254 || e >= 8257 && e <= 8259 || e === 8260 || e === 8261 || e === 8262 || e >= 8263 && e <= 8273 || e === 8274 || e === 8275 || e >= 8277 && e <= 8286 || e >= 8592 && e <= 8596 || e >= 8597 && e <= 8601 || e >= 8602 && e <= 8603 || e >= 8604 && e <= 8607 || e === 8608 || e >= 8609 && e <= 8610 || e === 8611 || e >= 8612 && e <= 8613 || e === 8614 || e >= 8615 && e <= 8621 || e === 8622 || e >= 8623 && e <= 8653 || e >= 8654 && e <= 8655 || e >= 8656 && e <= 8657 || e === 8658 || e === 8659 || e === 8660 || e >= 8661 && e <= 8691 || e >= 8692 && e <= 8959 || e >= 8960 && e <= 8967 || e === 8968 || e === 8969 || e === 8970 || e === 8971 || e >= 8972 && e <= 8991 || e >= 8992 && e <= 8993 || e >= 8994 && e <= 9e3 || e === 9001 || e === 9002 || e >= 9003 && e <= 9083 || e === 9084 || e >= 9085 && e <= 9114 || e >= 9115 && e <= 9139 || e >= 9140 && e <= 9179 || e >= 9180 && e <= 9185 || e >= 9186 && e <= 9254 || e >= 9255 && e <= 9279 || e >= 9280 && e <= 9290 || e >= 9291 && e <= 9311 || e >= 9472 && e <= 9654 || e === 9655 || e >= 9656 && e <= 9664 || e === 9665 || e >= 9666 && e <= 9719 || e >= 9720 && e <= 9727 || e >= 9728 && e <= 9838 || e === 9839 || e >= 9840 && e <= 10087 || e === 10088 || e === 10089 || e === 10090 || e === 10091 || e === 10092 || e === 10093 || e === 10094 || e === 10095 || e === 10096 || e === 10097 || e === 10098 || e === 10099 || e === 10100 || e === 10101 || e >= 10132 && e <= 10175 || e >= 10176 && e <= 10180 || e === 10181 || e === 10182 || e >= 10183 && e <= 10213 || e === 10214 || e === 10215 || e === 10216 || e === 10217 || e === 10218 || e === 10219 || e === 10220 || e === 10221 || e === 10222 || e === 10223 || e >= 10224 && e <= 10239 || e >= 10240 && e <= 10495 || e >= 10496 && e <= 10626 || e === 10627 || e === 10628 || e === 10629 || e === 10630 || e === 10631 || e === 10632 || e === 10633 || e === 10634 || e === 10635 || e === 10636 || e === 10637 || e === 10638 || e === 10639 || e === 10640 || e === 10641 || e === 10642 || e === 10643 || e === 10644 || e === 10645 || e === 10646 || e === 10647 || e === 10648 || e >= 10649 && e <= 10711 || e === 10712 || e === 10713 || e === 10714 || e === 10715 || e >= 10716 && e <= 10747 || e === 10748 || e === 10749 || e >= 10750 && e <= 11007 || e >= 11008 && e <= 11055 || e >= 11056 && e <= 11076 || e >= 11077 && e <= 11078 || e >= 11079 && e <= 11084 || e >= 11085 && e <= 11123 || e >= 11124 && e <= 11125 || e >= 11126 && e <= 11157 || e === 11158 || e >= 11159 && e <= 11263 || e >= 11776 && e <= 11777 || e === 11778 || e === 11779 || e === 11780 || e === 11781 || e >= 11782 && e <= 11784 || e === 11785 || e === 11786 || e === 11787 || e === 11788 || e === 11789 || e >= 11790 && e <= 11798 || e === 11799 || e >= 11800 && e <= 11801 || e === 11802 || e === 11803 || e === 11804 || e === 11805 || e >= 11806 && e <= 11807 || e === 11808 || e === 11809 || e === 11810 || e === 11811 || e === 11812 || e === 11813 || e === 11814 || e === 11815 || e === 11816 || e === 11817 || e >= 11818 && e <= 11822 || e === 11823 || e >= 11824 && e <= 11833 || e >= 11834 && e <= 11835 || e >= 11836 && e <= 11839 || e === 11840 || e === 11841 || e === 11842 || e >= 11843 && e <= 11855 || e >= 11856 && e <= 11857 || e === 11858 || e >= 11859 && e <= 11903 || e >= 12289 && e <= 12291 || e === 12296 || e === 12297 || e === 12298 || e === 12299 || e === 12300 || e === 12301 || e === 12302 || e === 12303 || e === 12304 || e === 12305 || e >= 12306 && e <= 12307 || e === 12308 || e === 12309 || e === 12310 || e === 12311 || e === 12312 || e === 12313 || e === 12314 || e === 12315 || e === 12316 || e === 12317 || e >= 12318 && e <= 12319 || e === 12320 || e === 12336 || e === 64830 || e === 64831 || e >= 65093 && e <= 65094;
}
var Tt, Et, Dt, Ot, kt, At, jt, Mt, Nt, Pt, Ft, It, Lt, Rt, zt, Bt, Vt, Ht, Ut, Wt = o((() => {
	H(), Fe(), qe(), Ye(), pt(), vt(), Tt = RegExp(`^${Je.source}*`), Et = RegExp(`${Je.source}*\$`), Dt = !!String.prototype.startsWith && "_a".startsWith("a", 1), Ot = !!String.fromCodePoint, kt = !!Object.fromEntries, At = !!String.prototype.codePointAt, jt = !!String.prototype.trimStart, Mt = !!String.prototype.trimEnd, Nt = Number.isSafeInteger ? Number.isSafeInteger : function(e) {
		return typeof e == "number" && isFinite(e) && Math.floor(e) === e && Math.abs(e) <= 9007199254740991;
	}, Pt = !0;
	try {
		Pt = yt("([^\\p{White_Space}\\p{Pattern_Syntax}]*)", "yu").exec("a")?.[0] === "a";
	} catch {
		Pt = !1;
	}
	Ft = Dt ? function(e, t, n) {
		return e.startsWith(t, n);
	} : function(e, t, n) {
		return e.slice(n, n + t.length) === t;
	}, It = Ot ? String.fromCodePoint : function() {
		for (var e = [...arguments], t = "", n = e.length, r = 0, i; n > r;) {
			if (i = e[r++], i > 1114111) throw RangeError(i + " is not a valid code point");
			t += i < 65536 ? String.fromCharCode(i) : String.fromCharCode(((i -= 65536) >> 10) + 55296, i % 1024 + 56320);
		}
		return t;
	}, Lt = kt ? Object.fromEntries : function(e) {
		for (var t = {}, n = 0, r = e; n < r.length; n++) {
			var i = r[n], a = i[0];
			t[a] = i[1];
		}
		return t;
	}, Rt = At ? function(e, t) {
		return e.codePointAt(t);
	} : function(e, t) {
		var n = e.length;
		if (!(t < 0 || t >= n)) {
			var r = e.charCodeAt(t), i;
			return r < 55296 || r > 56319 || t + 1 === n || (i = e.charCodeAt(t + 1)) < 56320 || i > 57343 ? r : (r - 55296 << 10) + (i - 56320) + 65536;
		}
	}, zt = jt ? function(e) {
		return e.trimStart();
	} : function(e) {
		return e.replace(Tt, "");
	}, Bt = Mt ? function(e) {
		return e.trimEnd();
	} : function(e) {
		return e.replace(Et, "");
	}, Pt ? (Ht = yt("([^\\p{White_Space}\\p{Pattern_Syntax}]*)", "yu"), Vt = function(e, t) {
		return Ht.lastIndex = t, Ht.exec(e)[1] ?? "";
	}) : Vt = function(e, t) {
		for (var n = [];;) {
			var r = Rt(e, t);
			if (r === void 0 || Ct(r) || wt(r)) break;
			n.push(r), t += r >= 65536 ? 2 : 1;
		}
		return It.apply(void 0, n);
	}, Ut = function() {
		function e(e, t) {
			t === void 0 && (t = {}), this.message = e, this.position = {
				offset: 0,
				line: 1,
				column: 1
			}, this.ignoreTag = !!t.ignoreTag, this.locale = t.locale, this.requiresOtherClause = !!t.requiresOtherClause, this.shouldParseSkeletons = !!t.shouldParseSkeletons;
		}
		return e.prototype.parse = function() {
			if (this.offset() !== 0) throw Error("parser can only be used once");
			return this.parseMessage(0, "", !1);
		}, e.prototype.parseMessage = function(e, t, n) {
			for (var r = []; !this.isEOF();) {
				var i = this.char();
				if (i === 123) {
					var a = this.parseArgument(e, n);
					if (a.err) return a;
					r.push(a.val);
				} else if (i === 125 && e > 0) break;
				else if (i === 35 && (t === "plural" || t === "selectordinal")) {
					var o = this.clonePosition();
					this.bump(), r.push({
						type: W.pound,
						location: K(o, this.clonePosition())
					});
				} else if (i === 60 && !this.ignoreTag && this.peek() === 47) {
					if (n) break;
					return this.error(U.UNMATCHED_CLOSING_TAG, K(this.clonePosition(), this.clonePosition()));
				} else if (i === 60 && !this.ignoreTag && bt(this.peek() || 0)) {
					var a = this.parseTag(e, t);
					if (a.err) return a;
					r.push(a.val);
				} else {
					var a = this.parseLiteral(e, t);
					if (a.err) return a;
					r.push(a.val);
				}
			}
			return {
				val: r,
				err: null
			};
		}, e.prototype.parseTag = function(e, t) {
			var n = this.clonePosition();
			this.bump();
			var r = this.parseTagName();
			if (this.bumpSpace(), this.bumpIf("/>")) return {
				val: {
					type: W.literal,
					value: `<${r}/>`,
					location: K(n, this.clonePosition())
				},
				err: null
			};
			if (this.bumpIf(">")) {
				var i = this.parseMessage(e + 1, t, !0);
				if (i.err) return i;
				var a = i.val, o = this.clonePosition();
				if (this.bumpIf("</")) {
					if (this.isEOF() || !bt(this.char())) return this.error(U.INVALID_TAG, K(o, this.clonePosition()));
					var s = this.clonePosition();
					return r === this.parseTagName() ? (this.bumpSpace(), this.bumpIf(">") ? {
						val: {
							type: W.tag,
							value: r,
							children: a,
							location: K(n, this.clonePosition())
						},
						err: null
					} : this.error(U.INVALID_TAG, K(o, this.clonePosition()))) : this.error(U.UNMATCHED_CLOSING_TAG, K(s, this.clonePosition()));
				}
				return this.error(U.UNCLOSED_TAG, K(n, this.clonePosition()));
			}
			return this.error(U.INVALID_TAG, K(n, this.clonePosition()));
		}, e.prototype.parseTagName = function() {
			var e = this.offset();
			for (this.bump(); !this.isEOF() && St(this.char());) this.bump();
			return this.message.slice(e, this.offset());
		}, e.prototype.parseLiteral = function(e, t) {
			for (var n = this.clonePosition(), r = "";;) {
				var i = this.tryParseQuote(t);
				if (i) {
					r += i;
					continue;
				}
				var a = this.tryParseUnquoted(e, t);
				if (a) {
					r += a;
					continue;
				}
				var o = this.tryParseLeftAngleBracket();
				if (o) {
					r += o;
					continue;
				}
				break;
			}
			var s = K(n, this.clonePosition());
			return {
				val: {
					type: W.literal,
					value: r,
					location: s
				},
				err: null
			};
		}, e.prototype.tryParseLeftAngleBracket = function() {
			return !this.isEOF() && this.char() === 60 && (this.ignoreTag || !xt(this.peek() || 0)) ? (this.bump(), "<") : null;
		}, e.prototype.tryParseQuote = function(e) {
			if (this.isEOF() || this.char() !== 39) return null;
			switch (this.peek()) {
				case 39: return this.bump(), this.bump(), "'";
				case 123:
				case 60:
				case 62:
				case 125: break;
				case 35:
					if (e === "plural" || e === "selectordinal") break;
					return null;
				default: return null;
			}
			this.bump();
			var t = [this.char()];
			for (this.bump(); !this.isEOF();) {
				var n = this.char();
				if (n === 39) {
					if (this.peek() === 39) t.push(39), this.bump();
					else {
						this.bump();
						break;
					}
				} else t.push(n);
				this.bump();
			}
			return It.apply(void 0, t);
		}, e.prototype.tryParseUnquoted = function(e, t) {
			if (this.isEOF()) return null;
			var n = this.char();
			return n === 60 || n === 123 || n === 35 && (t === "plural" || t === "selectordinal") || n === 125 && e > 0 ? null : (this.bump(), It(n));
		}, e.prototype.parseArgument = function(e, t) {
			var n = this.clonePosition();
			if (this.bump(), this.bumpSpace(), this.isEOF()) return this.error(U.EXPECT_ARGUMENT_CLOSING_BRACE, K(n, this.clonePosition()));
			if (this.char() === 125) return this.bump(), this.error(U.EMPTY_ARGUMENT, K(n, this.clonePosition()));
			var r = this.parseIdentifierIfPossible().value;
			if (!r) return this.error(U.MALFORMED_ARGUMENT, K(n, this.clonePosition()));
			if (this.bumpSpace(), this.isEOF()) return this.error(U.EXPECT_ARGUMENT_CLOSING_BRACE, K(n, this.clonePosition()));
			switch (this.char()) {
				case 125: return this.bump(), {
					val: {
						type: W.argument,
						value: r,
						location: K(n, this.clonePosition())
					},
					err: null
				};
				case 44: return this.bump(), this.bumpSpace(), this.isEOF() ? this.error(U.EXPECT_ARGUMENT_CLOSING_BRACE, K(n, this.clonePosition())) : this.parseArgumentOptions(e, t, r, n);
				default: return this.error(U.MALFORMED_ARGUMENT, K(n, this.clonePosition()));
			}
		}, e.prototype.parseIdentifierIfPossible = function() {
			var e = this.clonePosition(), t = this.offset(), n = Vt(this.message, t), r = t + n.length;
			return this.bumpTo(r), {
				value: n,
				location: K(e, this.clonePosition())
			};
		}, e.prototype.parseArgumentOptions = function(e, t, n, r) {
			var i = this.clonePosition(), a = this.parseIdentifierIfPossible().value, o = this.clonePosition();
			switch (a) {
				case "": return this.error(U.EXPECT_ARGUMENT_TYPE, K(i, o));
				case "number":
				case "date":
				case "time":
					this.bumpSpace();
					var s = null;
					if (this.bumpIf(",")) {
						this.bumpSpace();
						var c = this.clonePosition(), l = this.parseSimpleArgStyleIfPossible();
						if (l.err) return l;
						var u = Bt(l.val);
						if (u.length === 0) return this.error(U.EXPECT_ARGUMENT_STYLE, K(this.clonePosition(), this.clonePosition()));
						s = {
							style: u,
							styleLocation: K(c, this.clonePosition())
						};
					}
					var d = this.tryParseArgumentClose(r);
					if (d.err) return d;
					var f = K(r, this.clonePosition());
					if (s && Ft(s?.style, "::", 0)) {
						var p = zt(s.style.slice(2));
						if (a === "number") {
							var l = this.parseNumberSkeletonFromString(p, s.styleLocation);
							return l.err ? l : {
								val: {
									type: W.number,
									value: n,
									location: f,
									style: l.val
								},
								err: null
							};
						}
						if (p.length === 0) return this.error(U.EXPECT_DATE_TIME_SKELETON, f);
						var m = p;
						this.locale && (m = gt(p, this.locale));
						var u = {
							type: G.dateTime,
							pattern: m,
							location: s.styleLocation,
							parsedOptions: this.shouldParseSkeletons ? Xe(m) : {}
						};
						return {
							val: {
								type: a === "date" ? W.date : W.time,
								value: n,
								location: f,
								style: u
							},
							err: null
						};
					}
					return {
						val: {
							type: a === "number" ? W.number : a === "date" ? W.date : W.time,
							value: n,
							location: f,
							style: s?.style ?? null
						},
						err: null
					};
				case "plural":
				case "selectordinal":
				case "select":
					var h = this.clonePosition();
					if (this.bumpSpace(), !this.bumpIf(",")) return this.error(U.EXPECT_SELECT_ARGUMENT_OPTIONS, K(h, V({}, h)));
					this.bumpSpace();
					var g = this.parseIdentifierIfPossible(), _ = 0;
					if (a !== "select" && g.value === "offset") {
						if (!this.bumpIf(":")) return this.error(U.EXPECT_PLURAL_ARGUMENT_OFFSET_VALUE, K(this.clonePosition(), this.clonePosition()));
						this.bumpSpace();
						var l = this.tryParseDecimalInteger(U.EXPECT_PLURAL_ARGUMENT_OFFSET_VALUE, U.INVALID_PLURAL_ARGUMENT_OFFSET_VALUE);
						if (l.err) return l;
						this.bumpSpace(), g = this.parseIdentifierIfPossible(), _ = l.val;
					}
					var v = this.tryParsePluralOrSelectOptions(e, a, t, g);
					if (v.err) return v;
					var d = this.tryParseArgumentClose(r);
					if (d.err) return d;
					var y = K(r, this.clonePosition());
					return a === "select" ? {
						val: {
							type: W.select,
							value: n,
							options: Lt(v.val),
							location: y
						},
						err: null
					} : {
						val: {
							type: W.plural,
							value: n,
							options: Lt(v.val),
							offset: _,
							pluralType: a === "plural" ? "cardinal" : "ordinal",
							location: y
						},
						err: null
					};
				default: return this.error(U.INVALID_ARGUMENT_TYPE, K(i, o));
			}
		}, e.prototype.tryParseArgumentClose = function(e) {
			return this.isEOF() || this.char() !== 125 ? this.error(U.EXPECT_ARGUMENT_CLOSING_BRACE, K(e, this.clonePosition())) : (this.bump(), {
				val: !0,
				err: null
			});
		}, e.prototype.parseSimpleArgStyleIfPossible = function() {
			for (var e = 0, t = this.clonePosition(); !this.isEOF();) switch (this.char()) {
				case 39:
					this.bump();
					var n = this.clonePosition();
					if (!this.bumpUntil("'")) return this.error(U.UNCLOSED_QUOTE_IN_ARGUMENT_STYLE, K(n, this.clonePosition()));
					this.bump();
					break;
				case 123:
					e += 1, this.bump();
					break;
				case 125:
					if (e > 0) --e;
					else return {
						val: this.message.slice(t.offset, this.offset()),
						err: null
					};
					break;
				default: this.bump();
			}
			return {
				val: this.message.slice(t.offset, this.offset()),
				err: null
			};
		}, e.prototype.parseNumberSkeletonFromString = function(e, t) {
			var n = [];
			try {
				n = tt(e);
			} catch {
				return this.error(U.INVALID_NUMBER_SKELETON, t);
			}
			return {
				val: {
					type: G.number,
					tokens: n,
					location: t,
					parsedOptions: this.shouldParseSkeletons ? st(n) : {}
				},
				err: null
			};
		}, e.prototype.tryParsePluralOrSelectOptions = function(e, t, n, r) {
			for (var i, a = !1, o = [], s = /* @__PURE__ */ new Set(), c = r.value, l = r.location;;) {
				if (c.length === 0) {
					var u = this.clonePosition();
					if (t !== "select" && this.bumpIf("=")) {
						var d = this.tryParseDecimalInteger(U.EXPECT_PLURAL_ARGUMENT_SELECTOR, U.INVALID_PLURAL_ARGUMENT_SELECTOR);
						if (d.err) return d;
						l = K(u, this.clonePosition()), c = this.message.slice(u.offset, this.offset());
					} else break;
				}
				if (s.has(c)) return this.error(t === "select" ? U.DUPLICATE_SELECT_ARGUMENT_SELECTOR : U.DUPLICATE_PLURAL_ARGUMENT_SELECTOR, l);
				c === "other" && (a = !0), this.bumpSpace();
				var f = this.clonePosition();
				if (!this.bumpIf("{")) return this.error(t === "select" ? U.EXPECT_SELECT_ARGUMENT_SELECTOR_FRAGMENT : U.EXPECT_PLURAL_ARGUMENT_SELECTOR_FRAGMENT, K(this.clonePosition(), this.clonePosition()));
				var p = this.parseMessage(e + 1, t, n);
				if (p.err) return p;
				var m = this.tryParseArgumentClose(f);
				if (m.err) return m;
				o.push([c, {
					value: p.val,
					location: K(f, this.clonePosition())
				}]), s.add(c), this.bumpSpace(), i = this.parseIdentifierIfPossible(), c = i.value, l = i.location;
			}
			return o.length === 0 ? this.error(t === "select" ? U.EXPECT_SELECT_ARGUMENT_SELECTOR : U.EXPECT_PLURAL_ARGUMENT_SELECTOR, K(this.clonePosition(), this.clonePosition())) : this.requiresOtherClause && !a ? this.error(U.MISSING_OTHER_CLAUSE, K(this.clonePosition(), this.clonePosition())) : {
				val: o,
				err: null
			};
		}, e.prototype.tryParseDecimalInteger = function(e, t) {
			var n = 1, r = this.clonePosition();
			this.bumpIf("+") || this.bumpIf("-") && (n = -1);
			for (var i = !1, a = 0; !this.isEOF();) {
				var o = this.char();
				if (o >= 48 && o <= 57) i = !0, a = a * 10 + (o - 48), this.bump();
				else break;
			}
			var s = K(r, this.clonePosition());
			return i ? (a *= n, Nt(a) ? {
				val: a,
				err: null
			} : this.error(t, s)) : this.error(e, s);
		}, e.prototype.offset = function() {
			return this.position.offset;
		}, e.prototype.isEOF = function() {
			return this.offset() === this.message.length;
		}, e.prototype.clonePosition = function() {
			return {
				offset: this.position.offset,
				line: this.position.line,
				column: this.position.column
			};
		}, e.prototype.char = function() {
			var e = this.position.offset;
			if (e >= this.message.length) throw Error("out of bound");
			var t = Rt(this.message, e);
			if (t === void 0) throw Error(`Offset ${e} is at invalid UTF-16 code unit boundary`);
			return t;
		}, e.prototype.error = function(e, t) {
			return {
				val: null,
				err: {
					kind: e,
					message: this.message,
					location: t
				}
			};
		}, e.prototype.bump = function() {
			if (!this.isEOF()) {
				var e = this.char();
				e === 10 ? (this.position.line += 1, this.position.column = 1, this.position.offset += 1) : (this.position.column += 1, this.position.offset += e < 65536 ? 1 : 2);
			}
		}, e.prototype.bumpIf = function(e) {
			if (Ft(this.message, e, this.offset())) {
				for (var t = 0; t < e.length; t++) this.bump();
				return !0;
			}
			return !1;
		}, e.prototype.bumpUntil = function(e) {
			var t = this.offset(), n = this.message.indexOf(e, t);
			return n >= 0 ? (this.bumpTo(n), !0) : (this.bumpTo(this.message.length), !1);
		}, e.prototype.bumpTo = function(e) {
			if (this.offset() > e) throw Error(`targetOffset ${e} must be greater than or equal to the current offset ${this.offset()}`);
			for (e = Math.min(e, this.message.length);;) {
				var t = this.offset();
				if (t === e) break;
				if (t > e) throw Error(`targetOffset ${e} is at invalid UTF-16 code unit boundary`);
				if (this.bump(), this.isEOF()) break;
			}
		}, e.prototype.bumpSpace = function() {
			for (; !this.isEOF() && Ct(this.char());) this.bump();
		}, e.prototype.peek = function() {
			if (this.isEOF()) return null;
			var e = this.char(), t = this.offset();
			return this.message.charCodeAt(t + (e >= 65536 ? 2 : 1)) ?? null;
		}, e;
	}();
}));
function Gt(e) {
	e.forEach(function(e) {
		if (delete e.location, Ve(e) || He(e)) for (var t in e.options) delete e.options[t].location, Gt(e.options[t].value);
		else Re(e) && Ge(e.style) || (ze(e) || Be(e)) && Ke(e.style) ? delete e.style.location : We(e) && Gt(e.children);
	});
}
function Kt(e, t) {
	t === void 0 && (t = {}), t = V({
		shouldParseSkeletons: !0,
		requiresOtherClause: !0
	}, t);
	var n = new Ut(e, t).parse();
	if (n.err) {
		var r = SyntaxError(U[n.err.kind]);
		throw r.location = n.err.location, r.originalMessage = n.err.message, r;
	}
	return t?.captureLocation || Gt(n.val), n.val;
}
var qt = o((() => {
	H(), Fe(), Wt(), qe(), qe();
}));
function Jt(e, t) {
	var n = t && t.cache ? t.cache : an, r = t && t.serializer ? t.serializer : rn;
	return (t && t.strategy ? t.strategy : $t)(e, {
		cache: n,
		serializer: r
	});
}
function Yt(e) {
	return e == null || typeof e == "number" || typeof e == "boolean";
}
function Xt(e, t, n, r) {
	var i = Yt(r) ? r : n(r), a = t.get(i);
	return a === void 0 && (a = e.call(this, r), t.set(i, a)), a;
}
function Zt(e, t, n) {
	var r = Array.prototype.slice.call(arguments, 3), i = n(r), a = t.get(i);
	return a === void 0 && (a = e.apply(this, r), t.set(i, a)), a;
}
function Qt(e, t, n, r, i) {
	return n.bind(t, e, r, i);
}
function $t(e, t) {
	var n = e.length === 1 ? Xt : Zt;
	return Qt(e, this, n, t.cache.create(), t.serializer);
}
function en(e, t) {
	return Qt(e, this, Zt, t.cache.create(), t.serializer);
}
function tn(e, t) {
	return Qt(e, this, Xt, t.cache.create(), t.serializer);
}
function nn() {
	this.cache = Object.create(null);
}
var rn, an, on, sn = o((() => {
	rn = function() {
		return JSON.stringify(arguments);
	}, nn.prototype.get = function(e) {
		return this.cache[e];
	}, nn.prototype.set = function(e, t) {
		this.cache[e] = t;
	}, an = { create: function() {
		return new nn();
	} }, on = {
		variadic: en,
		monadic: tn
	};
})), q, J, cn, ln, un, dn = o((() => {
	H(), (function(e) {
		e.MISSING_VALUE = "MISSING_VALUE", e.INVALID_VALUE = "INVALID_VALUE", e.MISSING_INTL_API = "MISSING_INTL_API";
	})(q ||= {}), J = function(e) {
		je(t, e);
		function t(t, n, r) {
			var i = e.call(this, t) || this;
			return i.code = n, i.originalMessage = r, i;
		}
		return t.prototype.toString = function() {
			return `[formatjs Error: ${this.code}] ${this.message}`;
		}, t;
	}(Error), cn = function(e) {
		je(t, e);
		function t(t, n, r, i) {
			return e.call(this, `Invalid values for "${t}": "${n}". Options are "${Object.keys(r).join("\", \"")}"`, q.INVALID_VALUE, i) || this;
		}
		return t;
	}(J), ln = function(e) {
		je(t, e);
		function t(t, n, r) {
			return e.call(this, `Value for "${t}" must be of type ${n}`, q.INVALID_VALUE, r) || this;
		}
		return t;
	}(J), un = function(e) {
		je(t, e);
		function t(t, n) {
			return e.call(this, `The intl string context variable "${t}" was not provided to the string "${n}"`, q.MISSING_VALUE, n) || this;
		}
		return t;
	}(J);
}));
function fn(e) {
	return e.length < 2 ? e : e.reduce(function(e, t) {
		var n = e[e.length - 1];
		return !n || n.type !== Y.literal || t.type !== Y.literal ? e.push(t) : n.value += t.value, e;
	}, []);
}
function pn(e) {
	return typeof e == "function";
}
function mn(e, t, n, r, i, a, o) {
	if (e.length === 1 && Ie(e[0])) return [{
		type: Y.literal,
		value: e[0].value
	}];
	for (var s = [], c = 0, l = e; c < l.length; c++) {
		var u = l[c];
		if (Ie(u)) {
			s.push({
				type: Y.literal,
				value: u.value
			});
			continue;
		}
		if (Ue(u)) {
			typeof a == "number" && s.push({
				type: Y.literal,
				value: n.getNumberFormat(t).format(a)
			});
			continue;
		}
		var d = u.value;
		if (!(i && d in i)) throw new un(d, o);
		var f = i[d];
		if (Le(u)) {
			(!f || typeof f == "string" || typeof f == "number") && (f = typeof f == "string" || typeof f == "number" ? String(f) : ""), s.push({
				type: typeof f == "string" ? Y.literal : Y.object,
				value: f
			});
			continue;
		}
		if (ze(u)) {
			var p = typeof u.style == "string" ? r.date[u.style] : Ke(u.style) ? u.style.parsedOptions : void 0;
			s.push({
				type: Y.literal,
				value: n.getDateTimeFormat(t, p).format(f)
			});
			continue;
		}
		if (Be(u)) {
			var p = typeof u.style == "string" ? r.time[u.style] : Ke(u.style) ? u.style.parsedOptions : r.time.medium;
			s.push({
				type: Y.literal,
				value: n.getDateTimeFormat(t, p).format(f)
			});
			continue;
		}
		if (Re(u)) {
			var p = typeof u.style == "string" ? r.number[u.style] : Ge(u.style) ? u.style.parsedOptions : void 0;
			p && p.scale && (f *= p.scale || 1), s.push({
				type: Y.literal,
				value: n.getNumberFormat(t, p).format(f)
			});
			continue;
		}
		if (We(u)) {
			var m = u.children, h = u.value, g = i[h];
			if (!pn(g)) throw new ln(h, "function", o);
			var _ = g(mn(m, t, n, r, i, a).map(function(e) {
				return e.value;
			}));
			Array.isArray(_) || (_ = [_]), s.push.apply(s, _.map(function(e) {
				return {
					type: typeof e == "string" ? Y.literal : Y.object,
					value: e
				};
			}));
		}
		if (Ve(u)) {
			var v = u.options[f] || u.options.other;
			if (!v) throw new cn(u.value, f, Object.keys(u.options), o);
			s.push.apply(s, mn(v.value, t, n, r, i));
			continue;
		}
		if (He(u)) {
			var v = u.options[`=${f}`];
			if (!v) {
				if (!Intl.PluralRules) throw new J("Intl.PluralRules is not available in this environment.\nTry polyfilling it using \"@formatjs/intl-pluralrules\"\n", q.MISSING_INTL_API, o);
				var y = n.getPluralRules(t, { type: u.pluralType }).select(f - (u.offset || 0));
				v = u.options[y] || u.options.other;
			}
			if (!v) throw new cn(u.value, f, Object.keys(u.options), o);
			s.push.apply(s, mn(v.value, t, n, r, i, f - (u.offset || 0)));
			continue;
		}
	}
	return fn(s);
}
var Y, hn = o((() => {
	qt(), dn(), (function(e) {
		e[e.literal = 0] = "literal", e[e.object = 1] = "object";
	})(Y ||= {});
}));
function gn(e, t) {
	return t ? V(V(V({}, e || {}), t || {}), Object.keys(e).reduce(function(n, r) {
		return n[r] = V(V({}, e[r]), t[r] || {}), n;
	}, {})) : e;
}
function _n(e, t) {
	return t ? Object.keys(e).reduce(function(n, r) {
		return n[r] = gn(e[r], t[r]), n;
	}, V({}, e)) : e;
}
function vn(e) {
	return { create: function() {
		return {
			get: function(t) {
				return e[t];
			},
			set: function(t, n) {
				e[t] = n;
			}
		};
	} };
}
function yn(e) {
	return e === void 0 && (e = {
		number: {},
		dateTime: {},
		pluralRules: {}
	}), {
		getNumberFormat: Jt(function() {
			for (var e, t = [], n = 0; n < arguments.length; n++) t[n] = arguments[n];
			return new ((e = Intl.NumberFormat).bind.apply(e, Ne([void 0], t, !1)))();
		}, {
			cache: vn(e.number),
			strategy: on.variadic
		}),
		getDateTimeFormat: Jt(function() {
			for (var e, t = [], n = 0; n < arguments.length; n++) t[n] = arguments[n];
			return new ((e = Intl.DateTimeFormat).bind.apply(e, Ne([void 0], t, !1)))();
		}, {
			cache: vn(e.dateTime),
			strategy: on.variadic
		}),
		getPluralRules: Jt(function() {
			for (var e, t = [], n = 0; n < arguments.length; n++) t[n] = arguments[n];
			return new ((e = Intl.PluralRules).bind.apply(e, Ne([void 0], t, !1)))();
		}, {
			cache: vn(e.pluralRules),
			strategy: on.variadic
		})
	};
}
var bn, xn = o((() => {
	H(), qt(), sn(), hn(), bn = function() {
		function e(t, n, r, i) {
			n === void 0 && (n = e.defaultLocale);
			var a = this;
			if (this.formatterCache = {
				number: {},
				dateTime: {},
				pluralRules: {}
			}, this.format = function(e) {
				var t = a.formatToParts(e);
				if (t.length === 1) return t[0].value;
				var n = t.reduce(function(e, t) {
					return !e.length || t.type !== Y.literal || typeof e[e.length - 1] != "string" ? e.push(t.value) : e[e.length - 1] += t.value, e;
				}, []);
				return n.length <= 1 ? n[0] || "" : n;
			}, this.formatToParts = function(e) {
				return mn(a.ast, a.locales, a.formatters, a.formats, e, void 0, a.message);
			}, this.resolvedOptions = function() {
				return { locale: a.resolvedLocale?.toString() || Intl.NumberFormat.supportedLocalesOf(a.locales)[0] };
			}, this.getAst = function() {
				return a.ast;
			}, this.locales = n, this.resolvedLocale = e.resolveLocale(n), typeof t == "string") {
				if (this.message = t, !e.__parse) throw TypeError("IntlMessageFormat.__parse must be set to process `message` of type `string`");
				var o = i || {};
				o.formatters;
				var s = Me(o, ["formatters"]);
				this.ast = e.__parse(t, V(V({}, s), { locale: this.resolvedLocale }));
			} else this.ast = t;
			if (!Array.isArray(this.ast)) throw TypeError("A message must be provided as a String or AST.");
			this.formats = _n(e.formats, r), this.formatters = i && i.formatters || yn(this.formatterCache);
		}
		return Object.defineProperty(e, "defaultLocale", {
			get: function() {
				return e.memoizedDefaultLocale ||= new Intl.NumberFormat().resolvedOptions().locale, e.memoizedDefaultLocale;
			},
			enumerable: !1,
			configurable: !0
		}), e.memoizedDefaultLocale = null, e.resolveLocale = function(e) {
			if (Intl.Locale !== void 0) {
				var t = Intl.NumberFormat.supportedLocalesOf(e);
				return t.length > 0 ? new Intl.Locale(t[0]) : new Intl.Locale(typeof e == "string" ? e : e[0]);
			}
		}, e.__parse = Kt, e.formats = {
			number: {
				integer: { maximumFractionDigits: 0 },
				currency: { style: "currency" },
				percent: { style: "percent" }
			},
			date: {
				short: {
					month: "numeric",
					day: "numeric",
					year: "2-digit"
				},
				medium: {
					month: "short",
					day: "numeric",
					year: "numeric"
				},
				long: {
					month: "long",
					day: "numeric",
					year: "numeric"
				},
				full: {
					weekday: "long",
					month: "long",
					day: "numeric",
					year: "numeric"
				}
			},
			time: {
				short: {
					hour: "numeric",
					minute: "numeric"
				},
				medium: {
					hour: "numeric",
					minute: "numeric",
					second: "numeric"
				},
				long: {
					hour: "numeric",
					minute: "numeric",
					second: "numeric",
					timeZoneName: "short"
				},
				full: {
					hour: "numeric",
					minute: "numeric",
					second: "numeric",
					timeZoneName: "short"
				}
			}
		}, e;
	}();
})), X, Sn = o((() => {
	xn(), hn(), xn(), dn(), X = bn;
})), Cn = /* @__PURE__ */ c({
	DEFAULT_ON_PARSE_ERROR_STRATEGY: () => Dn,
	DEFAULT_OPTIONS: () => On,
	IntlMessageFormat: () => X,
	ON_PARSE_ERROR_STRATEGY: () => Q,
	default: () => kn,
	pluginName: () => An
});
function wn(e, t, n) {
	n === void 0 && (n = null);
	function r(e) {
		return e && e.indexOf("###") > -1 ? e.replace(/###/g, ".") : e;
	}
	function i() {
		return !e || typeof e == "string";
	}
	for (var a = typeof t == "string" ? t.split(".") : [].concat(t); a.length > 1;) {
		if (i()) return {};
		var o = r(a.shift());
		!e[o] && n && (e[o] = new n()), e = e[o];
	}
	return i() ? {} : {
		obj: e,
		k: r(a.shift())
	};
}
function Tn(e, t, n) {
	var r = wn(e, t, Object), i = r.obj, a = r.k;
	i[a] = n;
}
function En(e, t) {
	var n = wn(e, t), r = n.obj, i = n.k;
	if (r) return r[i];
}
var Z, Q, Dn, On, kn, An, jn = o((() => {
	Sn(), Z = function() {
		return Z = Object.assign || function(e) {
			for (var t, n = 1, r = arguments.length; n < r; n++) for (var i in t = arguments[n], t) Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
			return e;
		}, Z.apply(this, arguments);
	}, (function(e) {
		e.keepRaw = "keepRaw", e.replaceAnyway = "replaceAnyway";
	})(Q ||= {}), Dn = Q.replaceAnyway, On = {
		memoize: !1,
		memoizeFallback: !1,
		bindI18n: !1,
		bindI18nStore: !1,
		onParseError: Q.replaceAnyway
	}, kn = function() {
		function e() {
			this.mem = {};
		}
		return e.staticInit = function(t) {
			e._i18nextInstance = t;
		}, e.prototype.init = function(t, n) {
			var r = this;
			t === void 0 && (t = e._i18nextInstance);
			var i = {};
			if (t?.options && (t.options.i18nFormat && (i = t.options.i18nFormat), i.onParseError = t.options.onParseError, i.missingInterpolationHandler = t.options.missingInterpolationHandler, i.icuConfig = t.options.icuConfig, i.ignoreWarning = !!t.options.ignoreWarning), this.options = Object.assign(On, n, i), this.formats = this.options.formats, t) {
				var a = this.options, o = a.bindI18n, s = a.bindI18nStore, c = a.memoize;
				t.IntlMessageFormat = X, this.IntlMessageFormat = X, t.ICU = this, c && (o && t.on(o, function() {
					return r.clearCache();
				}), s && t.store.on(s, function() {
					return r.clearCache();
				}));
			}
			this.options.localeData && (Object.prototype.toString.apply(this.options.localeData) === "[object Array]" ? this.options.localeData.forEach(function(e) {
				return r.addLocaleData(e);
			}) : this.addLocaleData(this.options.localeData));
		}, e.prototype.addLocaleData = function(e) {
			(Object.prototype.toString.apply(e) === "[object Array]" ? e : [e]).forEach(function(e) {
				e && e.locale && X.__addLocaleData(e);
			});
		}, e.prototype.addUserDefinedFormats = function(e) {
			this.formats = this.formats ? Z(Z({}, this.formats), e) : e;
		}, e.prototype.checkMissingInterpolation = function(e, t, n, r, i) {
			if ((this.options.icuConfig || {}).strict === !1) return n;
			for (var a = {}, o = 0, s = e; o < s.length; o++) {
				var c = s[o];
				if (c.type === 1) {
					var l = c.value;
					if (n[l] === null || n[l] === void 0) {
						if (typeof this.options.missingInterpolationHandler == "function") {
							var u = this.options.missingInterpolationHandler({
								key: i,
								text: t,
								locale: r,
								interpolation: {
									key: l,
									val: n[l]
								}
							});
							if (typeof u == "string") {
								a[l] = u;
								continue;
							}
						}
						switch (this.options.onParseError) {
							case Q.keepRaw: throw Error();
							case Q.replaceAnyway:
								a[l] = "{" + l + "}";
								continue;
						}
						if (typeof this.options.onParseError == "function") {
							console.warn("[DEPRECATED] onParseError is deprecated, please use 'missingInterpolationHandler' instead of");
							var d = this.options.onParseError(t, l, r, this.IntlMessageFormat);
							if (d === !0) throw Error();
							a[l] = typeof d == "string" ? d : "{" + l + "}";
						} else this.options.ignoreWarning || console.warn("[Starling ICU Warning] The interpolation parameter \"{" + l + "}\" is missing in the translation text \"" + t + "\" for the key \"" + i + "\"\nSuggestions: check whether the value is null or undefined. Try using empty string '' as fallback! e.g I18n.t('key', { apple: count || '' })"), a[l] = "{" + l + "}";
					}
				}
			}
			return Object.assign({}, n, a);
		}, e.prototype.parse = function(e, t, n, r, i, a) {
			var o = a && a.resolved && a.resolved.res, s = this.options.memoize && n + "." + r + "." + i.replace(/\./g, "###");
			!o && t.thirdParamFallback && t.fallbackText && (e = t.fallbackText);
			var c;
			this.options.memoize && (c = En(this.mem, s));
			try {
				return c || (c = new this.IntlMessageFormat(e, n, this.formats, (this.options.icuConfig || {}).formatOptions), this.options.memoize && (this.options.memoizeFallback || !a || o) && Tn(this.mem, s, c)), c.format(this.checkMissingInterpolation(c.getAst(), e, t || {}, n, i));
			} catch {
				return e;
			}
		}, e.prototype.addLookupKeys = function(e, t, n, r, i) {
			return e;
		}, e.prototype.clearCache = function() {
			this.mem = {};
		}, e.type = "i18nFormat", e._i18nextInstance = null, e;
	}(), An = kn.name;
})), Mn = /* @__PURE__ */ c({ default: () => Ln }), Nn, Pn, Fn, In, Ln, Rn = o((() => {
	Nn = function() {
		return Nn = Object.assign || function(e) {
			for (var t, n = 1, r = arguments.length; n < r; n++) for (var i in t = arguments[n], t) Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
			return e;
		}, Nn.apply(this, arguments);
	}, Pn = "INCONTEXT-KEY-MATCH", Fn = /^\s*\[\[__starling_(\d+)_(.*)__\]\]\s*$/, In = function() {
		return document.getElementById(Pn);
	}, typeof window < "u" && (window.__STARLING_INCONTEXT_GLOBAL__HOOK__ = Nn({}, window.__STARLING_INCONTEXT_GLOBAL__HOOK__ || { payload: {} })), Ln = {
		name: "inContext",
		type: "postProcessor",
		process: function(e, t, n, r) {
			if (window && In() && !n.__STARLING_INCONTEXT_FLAG__) {
				window.__STARLING_INCONTEXT_GLOBAL_I18N__ || (window.__STARLING_INCONTEXT_GLOBAL_I18N__ = r), delete n.keySeparator, delete n.lngs;
				var i = 0;
				if (t = t.toString(), Fn.test(t)) {
					var a = t.match(Fn);
					a[0];
					var o = a[1], s = a[2];
					i = o, t = s;
				}
				if (Fn.test(e)) {
					var a = e.match(Fn);
					a[0];
					var o = a[1], s = a[2];
					e = s;
				}
				if (!window.__STARLING_INCONTEXT_GLOBAL__HOOK__.payload[t]) window.__STARLING_INCONTEXT_GLOBAL__HOOK__.payload[t] = [{
					options: n,
					default: e
				}], i = 0;
				else {
					var c = window.__STARLING_INCONTEXT_GLOBAL__HOOK__.payload[t].findIndex(function(e) {
						return JSON.stringify(e.options) === JSON.stringify(n);
					});
					c > -1 ? (window.__STARLING_INCONTEXT_GLOBAL__HOOK__.payload[t][c].default = e, i = c) : i = window.__STARLING_INCONTEXT_GLOBAL__HOOK__.payload[t].push({
						options: n,
						default: e
					}) - 1;
				}
				return "[[__starling_" + i + "_" + t + "__]]";
			}
			return e;
		}
	};
})), zn = /* @__PURE__ */ s(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	function t(e) {
		return e && typeof e == "object" && "default" in e ? e.default : e;
	}
	var n = t((Ae(), d(te))), r = (jn(), d(Cn)), i = t(r), a = t((Rn(), d(Mn)));
	function o(e, t) {
		if (!(e instanceof t)) throw TypeError("Cannot call a class as a function");
	}
	function s(e, t) {
		for (var n = 0; n < t.length; n++) {
			var r = t[n];
			r.enumerable = r.enumerable || !1, r.configurable = !0, "value" in r && (r.writable = !0), Object.defineProperty(e, r.key, r);
		}
	}
	function c(e, t, n) {
		return t && s(e.prototype, t), n && s(e, n), Object.defineProperty(e, "prototype", { writable: !1 }), e;
	}
	function l(e) {
		return u(e) || f(e) || p(e) || h();
	}
	function u(e) {
		if (Array.isArray(e)) return m(e);
	}
	function f(e) {
		if (typeof Symbol < "u" && e[Symbol.iterator] != null || e["@@iterator"] != null) return Array.from(e);
	}
	function p(e, t) {
		if (e) {
			if (typeof e == "string") return m(e, t);
			var n = Object.prototype.toString.call(e).slice(8, -1);
			if (n === "Object" && e.constructor && (n = e.constructor.name), n === "Map" || n === "Set") return Array.from(e);
			if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return m(e, t);
		}
	}
	function m(e, t) {
		(t == null || t > e.length) && (t = e.length);
		for (var n = 0, r = Array(t); n < t; n++) r[n] = e[n];
		return r;
	}
	function h() {
		throw TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
	}
	function g(e, t) {
		var n = typeof Symbol < "u" && e[Symbol.iterator] || e["@@iterator"];
		if (!n) {
			if (Array.isArray(e) || (n = p(e)) || t && e && typeof e.length == "number") {
				n && (e = n);
				var r = 0, i = function() {};
				return {
					s: i,
					n: function() {
						return r >= e.length ? { done: !0 } : {
							done: !1,
							value: e[r++]
						};
					},
					e: function(e) {
						throw e;
					},
					f: i
				};
			}
			throw TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var a = !0, o = !1, s;
		return {
			s: function() {
				n = n.call(e);
			},
			n: function() {
				var e = n.next();
				return a = e.done, e;
			},
			e: function(e) {
				o = !0, s = e;
			},
			f: function() {
				try {
					!a && n.return != null && n.return();
				} finally {
					if (o) throw s;
				}
			}
		};
	}
	for (var _ = /* @__PURE__ */ "AFN.EUR.ALL.DZD.USD.AOA.XCD.ARS.AMD.AWG.AUD.AZN.BSD.BHD.BDT.BBD.BYN.BZD.XOF.BMD.INR.BTN.BOB.BOV.BAM.BWP.NOK.BRL.BND.BGN.BIF.CVE.KHR.XAF.CAD.KYD.CLP.CLF.CNY.COP.COU.KMF.CDF.NZD.CRC.HRK.CUP.CUC.ANG.CZK.DKK.DJF.DOP.EGP.SVC.ERN.ETB.FKP.FJD.XPF.GMD.GEL.GHS.GIP.GTQ.GBP.GNF.GYD.HTG.HNL.HKD.HUF.ISK.IDR.XDR.IRR.IQD.ILS.JMD.JPY.JOD.KZT.KES.KPW.KRW.KWD.KGS.LAK.LBP.LSL.ZAR.LRD.LYD.CHF.MOP.MKD.MGA.MWK.MYR.MVR.MRO.MUR.XUA.MXN.MXV.MDL.MNT.MAD.MZN.MMK.NAD.NPR.NIO.NGN.OMR.PKR.PAB.PGK.PYG.PEN.PHP.PLN.QAR.RON.RUB.RWF.SHP.WST.STD.SAR.RSD.SCR.SLL.SGD.XSU.SBD.SOS.SSP.LKR.SDG.SRD.SZL.SEK.CHE.CHW.SYP.TWD.TJS.TZS.THB.TOP.TTD.TND.TRY.TMT.UGX.UAH.AED.USN.UYU.UYI.UZS.VUV.VEF.VND.YER.ZMW.ZWL.XBA.XBB.XBC.XBD.XTS.XXX.XAU.XPD.XPT.XAG".split("."), v = {}, y = 0; y < _.length; y++) v[_[y]] = {
		style: "currency",
		currency: _[y]
	};
	var b = { number: v }, x = {
		LOGGER: "logger",
		LAMGUAGE_DETECTOR: "languageDetector",
		LAMGUAGE_TRANSFORMER: "languageTransformer",
		BACKEND: "backend"
	};
	function S(e) {
		return function(t) {
			return t.type === e;
		};
	}
	function C(e, t) {
		var n = e;
		return (t || []).map(function(t) {
			n = t.process(e) || n;
		}), n;
	}
	var ee = {
		lng: "zh-CN",
		fallbackLng: ["en-US"],
		inContext: !0
	}, w = [i, a], T = /*#__PURE__*/ function() {
		function e(t, r) {
			if (o(this, e), this._waitingToAddResourceBundle = [], t != null && t.copiedI18nextInstance) {
				this.instance = t.copiedI18nextInstance;
				return;
			}
			this._handlePlugins(r), this._handleConfigs(t), this.instance = n.createInstance(), this.instance.isInitialized = !1;
		}
		return c(e, [
			{
				key: "_handlePlugins",
				value: function(e) {
					this.config?.icuConfig?.open === !1 && w.shift(), this.plugins = Array.isArray(e) ? e.concat(w) : w;
				}
			},
			{
				key: "_handleConfigs",
				value: function(e) {
					this.userLng = e?.lng || null, this.config = Object.assign({}, ee, e || {});
				}
			},
			{
				key: "language",
				get: function() {
					return (this.instance || {}).language;
				}
			},
			{
				key: "createInstance",
				value: function() {
					var e = this;
					return new Promise(function(t, n) {
						typeof window < "u" && !window.CocosEngine && e.config.inContext && (e.config.postProcess = ["inContext"].concat(e.config.postProcess || []), window.__STARLING_DEVTOOLS_I18N = e.instance), e.plugins.map(function(t) {
							t.name === "IES_INTL_ICU_PLUGIN" && t.staticInit(e.instance), e.instance.use(t);
						});
						var r = e.config;
						e.config.formats = Object.assign({}, e.config.formats, b);
						var i = C(r.lng, e.plugins.filter(S(x.LAMGUAGE_TRANSFORMER)));
						e.instance.init(Object.assign({}, r, {
							lng: i,
							i18nFormat: { formats: e.config.formats }
						}), function(r, i) {
							try {
								var a = g(e._waitingToAddResourceBundle), o;
								try {
									for (a.s(); !(o = a.n()).done;) {
										var s, c = o.value;
										(s = e.instance).addResourceBundle.apply(s, l(c));
									}
								} catch (e) {
									a.e(e);
								} finally {
									a.f();
								}
								e._waitingToAddResourceBundle = [];
							} catch {}
							r || (e._updateLanguages(), t({
								t: i,
								err: r
							})), e.init = !0, n({
								t: i,
								err: r
							});
						});
					});
				}
			},
			{
				key: "_updateLanguages",
				value: function() {
					this.languages = this.instance ? Array.from(new Set([this.instance.language].concat(l(this.instance.languages)))) : null;
				}
			},
			{
				key: "getLanguages",
				value: function() {
					return this.languages;
				}
			},
			{
				key: "changeLanguage",
				value: function(e, t) {
					var n = this;
					this.config.lng = e, this.instance.changeLanguage(e, function(e, r) {
						e || n._updateLanguages(), t && t(e, r);
					});
				}
			},
			{
				key: "changeLanguageWithPromise",
				value: function(e) {
					var t = this;
					return new Promise(function(n, r) {
						t.config.lng = e, t.instance.changeLanguage(e, function(e, i) {
							e && r({
								err: e,
								t: i
							}), t._updateLanguages(), n({
								err: e,
								t: i
							});
						});
					});
				}
			},
			{
				key: "getDir",
				value: function(e) {
					return this.instance.dir(e);
				}
			},
			{
				key: "t",
				value: function(e, t, n) {
					var r = Array.isArray(e) ? Array.from(e).map(function() {
						return " ";
					}).join("") : Array(e.length).fill(" "), i = Object.assign({
						keySeparator: r,
						nsSeparator: r
					}, t);
					return "thirdParamFallback" in this.config && this.config.thirdParamFallback && (i.thirdParamFallback = !0), this.instance.t(e, n, i);
				}
			},
			{
				key: "addResourceBundle",
				value: function(e, t, n, r, i) {
					return this.instance.isInitialized ? this.instance.addResourceBundle(e, t, n, r, i) : (this._waitingToAddResourceBundle.push([
						e,
						t,
						n,
						!!r,
						!!i
					]), this.instance);
				}
			},
			{
				key: "cloneInstance",
				value: function(t, n) {
					var r = this.instance.cloneInstance(t, n), i = new e({ copiedI18nextInstance: r });
					return i.t = this.t.bind(i), i.config = this.config, i.plugins = this.plugins, i.languages = this.languages, i.init = r.isInitialized || !!this.init, i.userLng = this.userLng, r.on("initialized", function() {
						i.init = !0;
					}), i;
				}
			}
		]), e;
	}(), E = "Starling_intl:", D = {
		warn: function() {
			var e, t = `${E} [WARNING]`, n = [...arguments];
			(e = console).warn.apply(e, [t].concat(n));
		},
		error: function() {
			var e, t = `${E} [ERROR]`, n = [...arguments];
			(e = console).error.apply(e, [t].concat(n));
		}
	};
	function O(e) {
		return new Promise(function(t, n) {
			if (Array.isArray(e) || (e = Array.from(e)), e.length <= 0) return t([]);
			var r = [];
			e = e.map(function(i, a) {
				return function() {
					(typeof i == "function" ? new Promise(i) : Promise.resolve(i)).then(function(n) {
						r[a] = n, a === e.length - 1 ? t(r) : e[a + 1]();
					}, n);
				};
			}), e[0]();
		});
	}
	function k(e, t, n) {
		return n ? t ? t(e) : e : ((!e || !e.then) && (e = Promise.resolve(e)), t ? e.then(t) : e);
	}
	function A(e, t) {
		try {
			var n = e();
		} catch (e) {
			return t(e);
		}
		return n && n.then ? n.then(void 0, t) : n;
	}
	function j() {}
	function M(e, t) {
		if (!t) return e && e.then ? e.then(j) : Promise.resolve();
	}
	function N(e) {
		return function() {
			var t = [...arguments];
			try {
				return Promise.resolve(e.apply(this, t));
			} catch (e) {
				return Promise.reject(e);
			}
		};
	}
	var P;
	(function(e) {
		e.intl3rdParty = "intl3rdParty", e.backend = "backend", e.logger = "logger", e.languageDetector = "languageDetector", e.postProcessor = "postProcessor", e.i18nFormat = "i18nFormat", e["3rdParty"] = "3rdParty";
	})(P ||= {});
	var F = /*#__PURE__*/ function() {
		function e(t) {
			o(this, e), this.plugins = [], this.i18nInstance = t?.i18nInstance ?? new T();
		}
		return c(e, [
			{
				key: "use",
				value: function(e) {
					return this.plugins.includes(e) ? (D.warn(`Plugin: ${e.name} has beeninit installed.`), this) : (this.plugins.push(e), this);
				}
			},
			{
				key: "init",
				value: function(e, t) {
					try {
						var n = this;
						return n.ignoreWarning = e.ignoreWarning, n.i18nInstance._handleConfigs(e), n.i18nInstance._handlePlugins(n.plugins), k(A(function() {
							return k(n.i18nInstance.createInstance(), function(e) {
								var r = e.err, i = e.t;
								return k(O(n.plugins.filter(function(e) {
									return e.type === P.intl3rdParty;
								}).map(N(function(e) {
									if (e && typeof e.init == "function") return M((e.init instanceof Promise ? e.init : N(function(t) {
										return Promise.resolve(e.init(t));
									}))(n));
								}))), function() {
									return typeof t == "function" && t(r, i), {
										err: r,
										t: i
									};
								});
							});
						}, function(e) {
							return D.error(`The instance init error: ${e}`), {
								err: e,
								t: function(e) {
									return e;
								}
							};
						}));
					} catch (e) {
						return Promise.reject(e);
					}
				}
			},
			{
				key: "language",
				get: function() {
					return (this.i18nInstance || {}).language;
				}
			},
			{
				key: "setLang",
				value: function(e, t) {
					var n = C(e, this.plugins.filter(S(x.LAMGUAGE_TRANSFORMER)));
					this.i18nInstance.changeLanguage(n, t);
				}
			},
			{
				key: "getLanguages",
				value: function() {
					return this.i18nInstance.getLanguages();
				}
			},
			{
				key: "setLangWithPromise",
				value: function(e) {
					var t = C(e, this.plugins.filter(S(x.LAMGUAGE_TRANSFORMER)));
					return this.i18nInstance.changeLanguageWithPromise(t);
				}
			},
			{
				key: "dir",
				value: function(e) {
					return this.i18nInstance.getDir(e);
				}
			},
			{
				key: "t",
				value: function(e, t, n) {
					return !this.ignoreWarning && (!this.i18nInstance || !this.i18nInstance.init) ? (D.error(`The instance has not been initialized: i18n.t('${e}'${t ? "," + JSON.stringify(t) : ""});`), n ?? (Array.isArray(e) ? e[0] : e)) : !e || typeof e == "string" && !e.trim() ? "" : this.i18nInstance.t(e, t, n);
				}
			},
			{
				key: "addResourceBundle",
				value: function(e, t, n, r, i) {
					return this.i18nInstance.addResourceBundle(e, t, n, r, i);
				}
			},
			{
				key: "cloneInstance",
				value: function(t) {
					var n = new e({ i18nInstance: this.i18nInstance.cloneInstance(t) });
					return n.t = this.t.bind(n), n.plugins = this.plugins, n.ignoreWarning = this.ignoreWarning, n;
				}
			}
		]), e;
	}(), I = new F(), ne = F;
	Object.defineProperty(e, "IntlMessageFormat", {
		enumerable: !0,
		get: function() {
			return r.IntlMessageFormat;
		}
	}), e.I18n = I, e.I18nConstructor = ne, e.I18nCore = T, e.Intl = F, e.default = I;
})), Bn = { UI_TRANSLATIONS_CHANGED: "editor:ui-translations-changed" }, Vn = {
	addNotes: {
		fallback: "Add notes",
		key: "cc_web_designstudio_phase2_button_addnotes"
	},
	align: {
		fallback: "Alignment",
		key: "alignment_web"
	},
	appearance: {
		fallback: "Appearance",
		key: "web_edit_text_apperance"
	},
	autoLayout: {
		fallback: "Auto layout",
		key: "cc_web_designstudio_ppt_button_autolayout"
	},
	background: {
		fallback: "Background",
		key: "web_graphic_background"
	},
	backgroundColor: {
		fallback: "Background color",
		key: "cc_web_designstudio_ppt_button_backgroundcolor"
	},
	contrast: {
		fallback: "Contrast",
		key: "web_graphic_text_adjust_contrast"
	},
	cornerRadius: {
		fallback: "Corner radius",
		key: "web_graphic_corner_radius"
	},
	crop: {
		fallback: "Crop",
		key: "cc_web_designstudio_phase2_title_crop"
	},
	fromCanvas: {
		fallback: "From canvas",
		key: "cc_web_designstudio_phase2_title_fromcanvas"
	},
	defaultColors: {
		fallback: "Default colors",
		key: "cc_web_aidesign_title_defaultcolors"
	},
	documentColors: {
		fallback: "Document colors",
		key: "cc_web_aidesign_title_documentcolors"
	},
	download: {
		fallback: "Download",
		key: "web_graphic_export_download"
	},
	fill: {
		fallback: "Fill",
		key: "web_elements_title_fill"
	},
	fillColor: {
		fallback: "Fill color",
		key: "web_graphic_shape_fill_color"
	},
	font: {
		fallback: "Font",
		key: "font_web"
	},
	image: {
		fallback: "Image",
		key: "cc_web_designstudio_phase2_title_imagae"
	},
	imageFill: {
		fallback: "Fill",
		key: "cc_web_designstudio_phase2_title_fill"
	},
	imageFit: {
		fallback: "Fit",
		key: "cc_web_designstudio_phase2_title_fit"
	},
	italic: {
		fallback: "Italic",
		key: "web_graphic_generaltips_italic"
	},
	letterSpacing: {
		fallback: "Letter spacing",
		key: "web_graphic_letter_spacing"
	},
	lineSpacing: {
		fallback: "Line spacing",
		key: "web_graphic_line_spacing"
	},
	luiTabToDesign: {
		fallback: "[Tab] to design",
		key: "cc_web_aidesign_placeholder_taptodesign"
	},
	opacity: {
		fallback: "Opacity",
		key: "web_graphic_text_opacity"
	},
	pptPage: {
		fallback: "Page",
		key: "page"
	},
	pptPageCount: {
		fallback: "{number} pages",
		key: "cc_web_designstudio_phase2_title_numberpages"
	},
	pptSpeakerNotes: {
		fallback: "Speaker notes",
		key: "cc_web_designstudio_ppt_title_speakernotes"
	},
	replace: {
		fallback: "Replace",
		key: "cc_web_designstudio_phase2_button_replace"
	},
	saturation: {
		fallback: "Saturation",
		key: "web_graphic_text_adjust_saturation"
	},
	shape: {
		fallback: "Shape",
		key: "web_elements_text_edit_shape"
	},
	size: {
		fallback: "Size",
		key: "web_parameter_text_size_button"
	},
	stroke: {
		fallback: "Stroke",
		key: "web_parameter_title_shape_stroke"
	},
	strokeColor: {
		fallback: "Stroke color",
		key: "web_graphic_shape_border"
	},
	text: {
		fallback: "Text",
		key: "cc_web_designstudio_phase2_title_text"
	},
	textColor: {
		fallback: "Text color",
		key: "web_graphic_text_color"
	},
	textStyle: {
		fallback: "Style",
		key: "web_graphic_text_style"
	},
	tile: {
		fallback: "Tile",
		key: "cc_web_designstudio_phase2_title_tile"
	},
	underline: {
		fallback: "Underline",
		key: "web_graphic_generaltips_underline"
	},
	uppercase: {
		fallback: "Uppercase",
		key: "web_graphic_generaltips_uppercase"
	},
	zoom: {
		fallback: "Zoom",
		key: "ai_design_zoom"
	}
}, Hn = /* @__PURE__ */ u(zn()), Un = {
	Presentation: "cc_web_designstudio_phase2_title_presentation",
	Present: "cc_web_designstudio_ppt_button_present",
	Fullscreen: "cc_web_designstudio_ppt_button_fullscreen",
	"Presenter view": "cc_web_designstudio_ppt_button_presenterview",
	"Enter fullscreen": "cc_web_designstudio_ppt_popup_button_enterfullscreen",
	"Exit fullscreen": "cc_web_designstudio_ppt_button_exitfullscreen",
	"Start from beginning": "cc_web_designstudio_ppt_button_startfrombeginning",
	Undo: "cc_web_designstudio_phase2_hovertip_undo",
	Redo: "cc_web_designstudio_phase2_hovertip_redo",
	Download: "web_graphic_export_download",
	Format: "web_graphic_export_file_type",
	"Advanced settings": "advanced_options",
	Pages: "cc_web_designstudio_ppt_title_pages",
	All: "cc_web_designstudio_ppt_option_all",
	Custom: "cc_web_designstudio_ppt_option_custom",
	Quality: "web_export_text_image_quality",
	Low: "web_export_text_quality_low",
	Medium: "web_export_text_quality_medium",
	High: "web_export_text_quality_high",
	"File downloaded": "web_graphic_export_success_tips",
	"Couldn't download. Try again.": "web_graphic_export_failed_tips",
	"Loading preview…": "loading_pro",
	"Loading editor…": "loading_pro",
	"Loading presentation…": "loading_pro",
	"Saving…": "web_graphic_draft_saving",
	"Saved locally": "space_settings_save_success",
	"No fonts found": "web_font_text_no_fonts_results",
	"Reload file": "RELOAD_TIPS",
	Exporting: "web_exporting"
}, $ = "en", Wn, Gn = !1;
function Kn(e, t) {
	for (let n of e) {
		if (typeof n != "string") continue;
		let e = t.find((e) => e.locale.toLowerCase() === n.toLowerCase()) || t.find((e) => new RegExp(e.matcher, "i").test(n));
		if (e) return e.locale;
	}
	return "en";
}
function qn() {
	return $;
}
function Jn(e, t = {}) {
	if (!Gn) return e.replace(/\{(\w+)\}/g, (e, n) => t[n] ?? e);
	let n = Un[e] || e, r = Hn.default.t(n, t, e);
	return r && r !== n ? r : e.replace(/\{(\w+)\}/g, (e, n) => t[n] ?? e);
}
function Yn(e = window.document) {
	let t = e.createTreeWalker(e.body, 4);
	for (let e = t.nextNode(); e; e = t.nextNode()) {
		let t = e.textContent.trim();
		Object.hasOwn(Un, t) && (e.textContent = e.textContent.replace(t, Jn(t)));
	}
	for (let t of e.querySelectorAll("[aria-label], [title], [placeholder], [alt]")) for (let e of [
		"aria-label",
		"title",
		"placeholder",
		"alt"
	]) {
		let n = t.getAttribute(e);
		Object.hasOwn(Un, n) && t.setAttribute(e, Jn(n));
	}
	e.documentElement.lang = $;
}
async function Xn(e) {
	if (!Wn) {
		let e = await fetch("/locales.json");
		if (!e.ok) throw Error("Could not load the editor language resources.");
		Wn = await e.json();
	}
	$ = Kn(e ? [e] : [...navigator.languages || [], navigator.language], Wn.supported), await Hn.default.init({
		lng: $,
		fallbackLng: ["en"],
		thirdParamFallback: !0,
		initImmediate: !1,
		resources: {
			en: { translation: Wn.translations.en },
			[$]: { translation: Wn.translations[$] }
		}
	}), Gn = !0;
}
function Zn(e) {
	let t = {};
	for (let [n, r] of Object.entries(Vn)) if (n === "pptPageCount") {
		if (e === void 0) continue;
		let i = `${e} ${e === 1 ? "page" : "pages"}`, a = Hn.default.t(r.key, {
			num: e,
			number: e
		}, i);
		t[n] = a && a !== r.key ? a : i;
	} else {
		let e = Hn.default.t(r.key, {}, r.fallback);
		t[n] = e && e !== r.key ? e : r.fallback;
	}
	return t;
}
function Qn(e) {
	let t, n;
	return async (r) => {
		Number.isInteger(r) && r >= 0 && (t = r);
		let i = `${$}:${t ?? ""}`;
		if (i !== n) {
			n = i;
			try {
				await e.send(Bn.UI_TRANSLATIONS_CHANGED, { translations: Zn(t) });
			} catch (e) {
				throw n === i && (n = void 0), e;
			}
		}
	};
}
export { Qn as createTranslationSync, Zn as editorTranslations, qn as getLocale, Xn as initializeI18n, Kn as resolveLocale, Jn as t, Yn as translateDocument };
