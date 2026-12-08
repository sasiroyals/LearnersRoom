package judge;

import java.io.*;
import java.lang.reflect.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/**
 * Runs the Java reference solutions of Important 150 (tests/test_i150.py drives it).
 * Reads one JSON case per line from stdin:
 *   {"pkg":"p_two_sum","kind":"fn","name":"twoSum","args":[[2,7,11,15],9]}
 *   {"pkg":"p_lru","kind":"design","cls":"RecentCache","args":[["RecentCache","put","get"],[[2],[1,1],[1]]]}
 * and prints one JSON line per case: {"got":...} or {"err":"...","line":N}, with "ms" and anything it printed ("out").
 * Comparing with the expected answer happens in Python, with the same rules the browser uses.
 * -Dlr.limit=<ms> sets the time limit of one case (10 s by default); with -Dlr.stop=true the first case past it ends
 * the run (the Java runner, infra/java-runner, uses both).
 * A case's line numbers are those of its own file: the runner puts "package ...; import ...;" on the first line.
 */
public class Runner {
    static final ByteArrayOutputStream CAUGHT = new ByteArrayOutputStream() {
        @Override public synchronized void write(byte[] b, int off, int len) { if (count < 4000) super.write(b, off, Math.min(len, 4000 - count)); }
        @Override public synchronized void write(int b) { if (count < 4000) super.write(b); }
    };

    public static void main(String[] a) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8");
        System.setOut(new PrintStream(CAUGHT, true, "UTF-8"));  // a solution's prints are not results; each case keeps its own
        long limit = Long.getLong("lr.limit", 10_000L);
        ExecutorService ex = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(null, r, "case", 1L << 28); t.setDaemon(true); return t; });
        String line;
        while ((line = in.readLine()) != null) {
            if (line.isBlank()) continue;
            Map<?, ?> c = (Map<?, ?>) new Json(line).value();
            CAUGHT.reset();
            long t0 = System.nanoTime();
            Future<String> f = ex.submit(() -> run(c));
            String res;
            try { res = f.get(limit, TimeUnit.MILLISECONDS); }
            catch (TimeoutException e) { f.cancel(true); res = "{\"err\":" + json("time limit (" + (limit % 1000 == 0 ? limit / 1000 + " s" : limit + " ms") + ")") + "}"; ex.shutdownNow(); ex = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(null, r, "case", 1L << 28); t.setDaemon(true); return t; }); }
            String printed = CAUGHT.toString(StandardCharsets.UTF_8);
            if (printed.length() > 2000) printed = printed.substring(0, 2000);
            boolean late = res.startsWith("{\"err\":\"time limit");
            out.println(res.substring(0, res.length() - 1) + ",\"ms\":" + Math.round((System.nanoTime() - t0) / 1e4) / 100.0 + (printed.isEmpty() ? "" : ",\"out\":" + json(printed)) + "}");
            if (late && Boolean.getBoolean("lr.stop")) Runtime.getRuntime().halt(0);  // the runner: a case that will not stop ends the run
        }
        System.exit(0);
    }

    static String run(Map<?, ?> c) {
        try {
            String pkg = (String) c.get("pkg");
            List<?> args = (List<?>) c.get("args");
            if ("design".equals(c.get("kind"))) {
                Class<?> k = Class.forName(pkg + "." + c.get("cls"));
                List<?> names = (List<?>) args.get(0), params = (List<?>) args.get(1);
                Object obj = null; List<Object> res = new ArrayList<>();
                for (int i = 0; i < names.size(); i++) {
                    String n = (String) names.get(i); List<?> ps = (List<?>) params.get(i);
                    if (n.equals(c.get("cls"))) {
                        Constructor<?> ctor = k.getDeclaredConstructors()[0]; ctor.setAccessible(true);
                        obj = ctor.newInstance(convertAll(ctor.getGenericParameterTypes(), ps)); res.add(null);
                    } else {
                        Method m = find(k, n); m.setAccessible(true);
                        Object r = m.invoke(obj, convertAll(m.getGenericParameterTypes(), ps));
                        res.add(m.getReturnType() == void.class ? null : r);
                    }
                }
                return "{\"got\":" + json(res) + "}";
            }
            Class<?> k = Class.forName(pkg + ".Solution");
            Constructor<?> ctor = k.getDeclaredConstructor(); ctor.setAccessible(true);
            Object sol = ctor.newInstance();
            Method m = find(k, (String) c.get("name")); m.setAccessible(true);
            Object[] vals = convertAll(m.getGenericParameterTypes(), args);
            Object r = m.invoke(sol, vals);
            Class<?> rt = m.getReturnType() == void.class ? m.getParameterTypes()[0] : m.getReturnType();
            Object v = m.getReturnType() == void.class ? vals[0] : r;
            if (v == null && (rt == ListNode.class || rt == TreeNode.class || rt == RandomNode.class || rt == NextNode.class || rt == GraphNode.class)) return "{\"got\":[]}";  // an empty list, tree or graph
            return "{\"got\":" + json(v) + "}";
        } catch (InvocationTargetException e) {
            Throwable t = e.getCause();
            String pkg = c.get("pkg") + ".";
            int line = -1;
            for (StackTraceElement el : t.getStackTrace()) if (el.getClassName().startsWith(pkg) && el.getLineNumber() > 0) { line = el.getLineNumber(); break; }
            String msg = t.getClass().getSimpleName() + (t.getMessage() == null ? "" : ": " + t.getMessage());
            if (t instanceof StackOverflowError) msg = "StackOverflowError: too many nested calls (does the recursion ever stop?)";
            return "{\"err\":" + json(msg + (line > 0 ? " (line " + line + ")" : "")) + (line > 0 ? ",\"line\":" + line : "") + "}";
        } catch (Throwable t) {
            return "{\"err\":" + json("harness: " + t) + "}";
        }
    }

    static Method find(Class<?> k, String name) throws NoSuchMethodException {
        for (Method m : k.getDeclaredMethods()) if (m.getName().equals(name)) return m;
        throw new NoSuchMethodException(name);
    }

    static Object[] convertAll(Type[] ts, List<?> vs) {
        Object[] out = new Object[ts.length];
        for (int i = 0; i < ts.length; i++) out[i] = convert(ts[i], vs.get(i));
        return out;
    }

    static Object convert(Type t, Object v) {
        if (t instanceof ParameterizedType) {
            Type inner = ((ParameterizedType) t).getActualTypeArguments()[0];
            List<Object> l = new ArrayList<>();
            for (Object x : (List<?>) v) l.add(convert(inner, x));
            return l;
        }
        Class<?> k = (Class<?>) t;
        if (v == null) return null;
        if (k == int.class || k == Integer.class) return ((Number) v).intValue();
        if (k == long.class || k == Long.class) return ((Number) v).longValue();
        if (k == double.class || k == Double.class) return ((Number) v).doubleValue();
        if (k == boolean.class || k == Boolean.class) return v;
        if (k == char.class || k == Character.class) return ((String) v).charAt(0);
        if (k == String.class) return v;
        if (k == ListNode.class && v instanceof Map) {   // {"nodes": [...], "tail_to": i}: the last node points back at node i
            Map<?, ?> m = (Map<?, ?>) v; List<?> l = (List<?>) m.get("nodes"); ListNode[] ns = new ListNode[l.size()];
            for (int i = 0; i < ns.length; i++) ns[i] = new ListNode(((Number) l.get(i)).intValue());
            for (int i = 0; i + 1 < ns.length; i++) ns[i].next = ns[i + 1];
            int to = m.get("tail_to") == null ? -1 : ((Number) m.get("tail_to")).intValue();
            if (ns.length > 0 && to >= 0) ns[ns.length - 1].next = ns[to];
            return ns.length == 0 ? null : ns[0];
        }
        if (k == RandomNode.class) {
            List<?> l = (List<?>) v; RandomNode[] ns = new RandomNode[l.size()];
            for (int i = 0; i < ns.length; i++) ns[i] = new RandomNode(((Number) ((List<?>) l.get(i)).get(0)).intValue());
            for (int i = 0; i < ns.length; i++) { if (i + 1 < ns.length) ns[i].next = ns[i + 1]; Object r = ((List<?>) l.get(i)).get(1); ns[i].random = r == null ? null : ns[((Number) r).intValue()]; }
            return ns.length == 0 ? null : ns[0];
        }
        if (k == NextNode.class) {
            List<?> l = (List<?>) v; if (l.isEmpty() || l.get(0) == null) return null;
            NextNode[] ns = new NextNode[l.size()];
            for (int i = 0; i < l.size(); i++) if (l.get(i) != null) ns[i] = new NextNode(((Number) l.get(i)).intValue());
            int kid = 1;
            for (NextNode n : ns) { if (n == null) continue; if (kid < ns.length) n.left = ns[kid++]; if (kid < ns.length) n.right = ns[kid++]; }
            return ns[0];
        }
        if (k == GraphNode.class) {
            List<?> l = (List<?>) v; GraphNode[] ns = new GraphNode[l.size()];
            for (int i = 0; i < ns.length; i++) ns[i] = new GraphNode(i + 1);
            for (int i = 0; i < ns.length; i++) for (Object j : (List<?>) l.get(i)) ns[i].neighbors.add(ns[((Number) j).intValue() - 1]);
            return ns.length == 0 ? null : ns[0];
        }
        if (k == ListNode.class) { ListNode head = null; List<?> l = (List<?>) v; for (int i = l.size() - 1; i >= 0; i--) head = new ListNode(((Number) l.get(i)).intValue(), head); return head; }
        if (k == TreeNode.class) return tree((List<?>) v);
        if (k.isArray()) {
            List<?> l = (List<?>) v; Object arr = Array.newInstance(k.getComponentType(), l.size());
            for (int i = 0; i < l.size(); i++) Array.set(arr, i, convert(k.getComponentType(), l.get(i)));
            return arr;
        }
        throw new IllegalArgumentException("cannot convert to " + k);
    }

    static TreeNode tree(List<?> l) {
        if (l.isEmpty() || l.get(0) == null) return null;
        TreeNode[] ns = new TreeNode[l.size()];
        for (int i = 0; i < l.size(); i++) if (l.get(i) != null) ns[i] = new TreeNode(((Number) l.get(i)).intValue());
        int kid = 1;
        for (TreeNode n : ns) {
            if (n == null) continue;
            if (kid < ns.length) n.left = ns[kid++];
            if (kid < ns.length) n.right = ns[kid++];
        }
        return ns[0];
    }

    static String json(Object v) {
        if (v == null) return "null";
        if (v instanceof String) return quote((String) v);
        if (v instanceof Character) return quote(String.valueOf(v));
        if (v instanceof Double || v instanceof Float) { double d = ((Number) v).doubleValue(); return Double.isFinite(d) ? Double.toString(d) : "null"; }
        if (v instanceof Number || v instanceof Boolean) return v.toString();
        if (v instanceof RandomNode) {
            List<RandomNode> ns = new ArrayList<>(); Map<RandomNode, Integer> at = new IdentityHashMap<>();
            for (RandomNode n = (RandomNode) v; n != null && ns.size() < 100001; n = n.next) { at.put(n, ns.size()); ns.add(n); }
            List<Object> l = new ArrayList<>();
            for (RandomNode n : ns) l.add(Arrays.asList(n.val, n.random == null ? null : at.get(n.random)));
            return json(l);
        }
        if (v instanceof NextNode) {
            List<Object> out = new ArrayList<>(); List<NextNode> level = new ArrayList<>(List.of((NextNode) v));
            while (!level.isEmpty()) {
                List<Object> row = new ArrayList<>(); for (NextNode n = level.get(0); n != null && row.size() < 100001; n = n.next) row.add(n.val);
                out.add(row); List<NextNode> nx = new ArrayList<>();
                for (NextNode n : level) { if (n.left != null) nx.add(n.left); if (n.right != null) nx.add(n.right); }
                level = nx;
            }
            return json(out);
        }
        if (v instanceof GraphNode) {
            List<GraphNode> order = new ArrayList<>(List.of((GraphNode) v)); Set<GraphNode> seen = Collections.newSetFromMap(new IdentityHashMap<>()); seen.add((GraphNode) v);
            for (int i = 0; i < order.size(); i++) for (GraphNode m : order.get(i).neighbors) if (seen.add(m)) order.add(m);
            order.sort(Comparator.comparingInt(n -> n.val));
            List<Object> l = new ArrayList<>();
            for (GraphNode n : order) { List<Integer> row = new ArrayList<>(); for (GraphNode m : n.neighbors) row.add(m.val); Collections.sort(row); l.add(row); }
            return json(l);
        }
        if (v instanceof QuadNode) {
            QuadNode q = (QuadNode) v;
            if (q.isLeaf) return q.val ? "1" : "0";
            return "[" + json(q.topLeft) + "," + json(q.topRight) + "," + json(q.bottomLeft) + "," + json(q.bottomRight) + "]";
        }
        if (v instanceof ListNode) { List<Object> l = new ArrayList<>(); for (ListNode n = (ListNode) v; n != null && l.size() < 100001; n = n.next) l.add(n.val); return json(l); }
        if (v instanceof TreeNode) {
            List<Object> l = new ArrayList<>(); Deque<TreeNode> q = new ArrayDeque<>(); List<TreeNode> all = new ArrayList<>(); all.add((TreeNode) v);
            for (int i = 0; i < all.size(); i++) { TreeNode n = all.get(i); if (n == null) { l.add(null); continue; } l.add(n.val); all.add(n.left); all.add(n.right); }
            while (!l.isEmpty() && l.get(l.size() - 1) == null) l.remove(l.size() - 1);
            return json(l);
        }
        if (v.getClass().isArray()) { List<Object> l = new ArrayList<>(); for (int i = 0; i < Array.getLength(v); i++) l.add(Array.get(v, i)); return json(l); }
        if (v instanceof Collection) { StringBuilder sb = new StringBuilder("["); boolean first = true; for (Object x : (Collection<?>) v) { if (!first) sb.append(','); sb.append(json(x)); first = false; } return sb.append(']').toString(); }
        return quote(v.toString());
    }

    static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : s.toCharArray()) {
            if (ch == '"' || ch == '\\') sb.append('\\').append(ch);
            else if (ch < 0x20) sb.append(String.format("\\u%04x", (int) ch));
            else sb.append(ch);
        }
        return sb.append('"').toString();
    }

    /** A small JSON reader: objects, arrays, strings, numbers, true, false, null. */
    static class Json {
        final String s; int i;
        Json(String s) { this.s = s; }
        Object value() {
            ws(); char ch = s.charAt(i);
            if (ch == '{') { i++; Map<String, Object> m = new LinkedHashMap<>(); ws(); if (s.charAt(i) == '}') { i++; return m; }
                while (true) { ws(); String k = (String) value(); ws(); i++; m.put(k, value()); ws(); if (s.charAt(i++) == '}') return m; } }
            if (ch == '[') { i++; List<Object> l = new ArrayList<>(); ws(); if (s.charAt(i) == ']') { i++; return l; }
                while (true) { l.add(value()); ws(); if (s.charAt(i++) == ']') return l; } }
            if (ch == '"') { StringBuilder sb = new StringBuilder(); i++;
                while (s.charAt(i) != '"') { char c = s.charAt(i++); if (c == '\\') { char e = s.charAt(i++);
                    switch (e) { case 'n': sb.append('\n'); break; case 't': sb.append('\t'); break; case 'r': sb.append('\r'); break; case 'b': sb.append('\b'); break; case 'f': sb.append('\f'); break;
                        case 'u': sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; break; default: sb.append(e); } } else sb.append(c); }
                i++; return sb.toString(); }
            if (s.startsWith("true", i)) { i += 4; return true; }
            if (s.startsWith("false", i)) { i += 5; return false; }
            if (s.startsWith("null", i)) { i += 4; return null; }
            int st = i; while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            String n = s.substring(st, i);
            if (n.contains(".") || n.contains("e") || n.contains("E")) return Double.parseDouble(n);
            long l = Long.parseLong(n); return l;
        }
        void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
    }
}
