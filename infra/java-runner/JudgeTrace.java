/*
 * Records one Important 150 test of a student's Java code, line by line, for "Visualize my code".
 *
 *   java -cp <this class> JudgeTrace <classpath> <package> <case.json> <maxLines> <maxSteps> <wallMs>
 *
 * It starts judge.Runner (tests/java/judge) on the one case under the Java debugger (JDI), stops before every line
 * of the student's own classes (the package), and writes down the call stack, the variables of the running method
 * and the lists, trees and objects they point at. It prints one JSON object with the same shape as harness.trace in
 * src/judge/harness.py makes for Python, so the page draws both the same way:
 *   {"steps":[{"e":"call|line|return","l":line,"fn":name,"st":[names],"v":{name:value},"h":{id:node},"r":value}],
 *    "got":..., "err":"...", "line":N, "counts":{"lines","calls","depth"}, "perLine":{line:count}, "truncated":bool}
 * Nothing is guessed: every value is read from the running program.
 */
import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;

public class JudgeTrace {
    static final int ITEMS = 64, NODES = 160;
    static String pkg;
    static int maxLines, maxSteps;
    static final List<String> steps = new ArrayList<>();
    static final Map<Long, Integer> ids = new HashMap<>();
    static final List<String> stack = new ArrayList<>();
    static final Map<Integer, Integer> perLine = new TreeMap<>();
    static int lines = 0, calls = 0, depthMax = 0, budget = 0;
    static String stopped = null;
    static final Map<Integer, Integer> lastLine = new HashMap<>();  // depth -> the line that frame was on
    static int prevDepth = 0;

    public static void main(String[] a) throws Exception {
        String cp = a[0];
        pkg = a[1] + ".";
        String kase = Files.readString(Path.of(a[2]), StandardCharsets.UTF_8).trim();
        maxLines = Integer.parseInt(a[3]);
        maxSteps = Integer.parseInt(a[4]);
        long wall = Long.parseLong(a[5]), t0 = System.currentTimeMillis();

        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        ProcessBuilder pb = new ProcessBuilder(java, "-Xmx256m", "-Xss64m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1",
            "-agentlib:jdwp=transport=dt_socket,server=y,suspend=y,address=127.0.0.1:0", "-Dlr.limit=" + (wall * 4), "-cp", cp, "judge.Runner");
        pb.environment().clear();
        pb.environment().put("LANG", "C.UTF-8");
        pb.redirectErrorStream(false);
        Process p = pb.start();
        BufferedReader pout = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8));
        String first = pout.readLine();
        Matcher m = first == null ? null : Pattern.compile("address: .*?(\\d+)\\s*$").matcher(first);
        if (m == null || !m.find()) { p.destroyForcibly(); throw new IOException("the debugger did not start: " + first); }
        AttachingConnector ac = Bootstrap.virtualMachineManager().attachingConnectors().stream()
            .filter(c -> c.name().equals("com.sun.jdi.SocketAttach")).findFirst().orElseThrow();
        Map<String, Connector.Argument> args = ac.defaultArguments();
        args.get("hostname").setValue("127.0.0.1");
        args.get("port").setValue(m.group(1));
        VirtualMachine vm = ac.attach(args);
        try (OutputStream in = p.getOutputStream()) { in.write((kase + "\n").getBytes(StandardCharsets.UTF_8)); }

        EventRequestManager erm = vm.eventRequestManager();
        ClassPrepareRequest cpr = erm.createClassPrepareRequest();
        cpr.addClassFilter(pkg + "*");
        cpr.enable();
        List<BreakpointRequest> bps = new ArrayList<>();
        StepRequest step = null;
        String[] lib = {"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*", "judge.*"};
        boolean done = false;
        EventQueue q = vm.eventQueue();
        while (!done) {
            EventSet set;
            try { set = q.remove(500); } catch (VMDisconnectedException e) { break; }
            if (System.currentTimeMillis() - t0 > wall && stopped == null) {
                stopped = "Stopped after " + (wall / 1000) + " seconds of recording: the code does not seem to finish.";
                break;
            }
            if (set == null) continue;
            for (Event ev : set) {
                if (ev instanceof ClassPrepareEvent ce) {
                    for (Method me : ce.referenceType().methods()) {
                        if (me.isAbstract() || me.isNative() || me.location() == null || shownName(me) == null) continue;
                        BreakpointRequest br = erm.createBreakpointRequest(me.location());
                        br.enable();
                        bps.add(br);
                    }
                } else if (ev instanceof BreakpointEvent be) {
                    if (step == null) {  // the first line of the student's code: from here on, step through it
                        step = erm.createStepRequest(be.thread(), StepRequest.STEP_LINE, StepRequest.STEP_INTO);
                        for (String x : lib) step.addClassExclusionFilter(x);
                        step.enable();
                        MethodExitRequest mx = erm.createMethodExitRequest();
                        mx.addClassFilter(pkg + "*");
                        mx.addThreadFilter(be.thread());
                        mx.enable();
                        for (BreakpointRequest br : bps) br.disable();
                        cpr.disable();
                        onLine(be.thread(), be.location());
                    }
                } else if (ev instanceof StepEvent se) {
                    onLine(se.thread(), se.location());
                } else if (ev instanceof MethodExitEvent me) {
                    onExit(me.thread(), me.method(), me.location(), me.returnValue());
                } else if (ev instanceof VMDeathEvent || ev instanceof VMDisconnectEvent) {
                    done = true;
                }
                if (stopped != null) break;
            }
            if (stopped != null) break;
            if (!done) set.resume();
        }
        String got = null;
        if (stopped != null) {
            try { vm.exit(1); } catch (Exception e) { /* already gone */ }
            p.destroyForcibly();
        } else {
            String l;
            while ((l = pout.readLine()) != null) if (l.startsWith("{")) got = l;
        }
        p.waitFor();
        StringBuilder o = new StringBuilder("{\"steps\":[").append(String.join(",", steps)).append("]");
        if (stopped != null) o.append(",\"err\":").append(str(stopped));
        else if (got != null) o.append(",\"run\":").append(got);
        else o.append(",\"err\":").append(str("The Java program stopped without an answer: " + tail(new String(p.getErrorStream().readAllBytes(), StandardCharsets.UTF_8))));
        o.append(",\"counts\":{\"lines\":").append(lines).append(",\"calls\":").append(calls).append(",\"depth\":").append(depthMax).append("}");
        o.append(",\"perLine\":{");
        boolean f = true;
        for (var e : perLine.entrySet()) { if (!f) o.append(","); o.append("\"").append(e.getKey()).append("\":").append(e.getValue()); f = false; }
        o.append("},\"truncated\":").append(steps.size() >= maxSteps).append("}");
        PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8");
        out.println(o);
    }

    static String tail(String s) {
        s = s.replaceAll("(?m)^Picked up .*\\R", "").trim();
        return s.length() > 300 ? s.substring(s.length() - 300) : s;
    }

    /* the name shown for a method, or null for one that is not the student's own step (lambdas, bridges) */
    static String shownName(Method me) {
        if (me.isSynthetic() || me.isBridge() || me.isStaticInitializer() || me.name().startsWith("lambda$")) return null;
        if (me.declaringType().name().contains("$$")) return null;
        if (me.isConstructor() && me.declaringType().name().equals(pkg + "Solution") && me.argumentTypeNames().isEmpty()) return null;  // the judge makes the Solution object; not the student's step
        return me.isConstructor() ? simple(me.declaringType().name()) : me.name();
    }

    static List<StackFrame> mine(ThreadReference t) throws IncompatibleThreadStateException {
        List<StackFrame> fs = new ArrayList<>(t.frames());
        Collections.reverse(fs);
        List<StackFrame> keep = new ArrayList<>();
        for (StackFrame f : fs) {
            Location l = f.location();
            if (l.declaringType().name().startsWith(pkg) && shownName(l.method()) != null) keep.add(f);
        }
        return keep;
    }

    static void onLine(ThreadReference t, Location loc) throws Exception {
        if (shownName(loc.method()) == null) return;  // a lambda runs as part of its line
        List<StackFrame> fs = mine(t);
        while (stack.size() < fs.size()) {  // entered a method (a call)
            StackFrame f = fs.get(stack.size());
            stack.add(shownName(f.location().method()));
            calls++;
            depthMax = Math.max(depthMax, stack.size());
            if (stack.size() == fs.size()) record("call", f, fs, null, false);
        }
        while (stack.size() > fs.size()) stack.remove(stack.size() - 1);  // left one without an exit event (an exception)
        int line = loc.lineNumber(), d = fs.size();
        boolean back = d < prevDepth && Objects.equals(lastLine.get(d), line);  // back in the caller, part way through the same line
        prevDepth = d;
        lastLine.put(d, line);
        if (back) return;
        lines++;
        perLine.merge(line, 1, Integer::sum);
        if (lines > maxLines) { stopped = "Stopped after " + String.format("%,d", maxLines) + " lines: the code does not seem to finish."; return; }
        record("line", fs.get(fs.size() - 1), fs, null, false);
    }

    static void onExit(ThreadReference t, Method me, Location loc, Value rv) throws Exception {
        if (shownName(me) == null || stack.isEmpty()) return;
        List<StackFrame> fs = mine(t);
        if (fs.isEmpty()) return;
        boolean none = me.isConstructor() || "void".equals(me.returnTypeName());
        record("return", fs.get(fs.size() - 1), fs, none ? null : rv, true);
        stack.remove(stack.size() - 1);
    }

    // ---------------------------------------------------------------- one step

    static void record(String ev, StackFrame f, List<StackFrame> fs, Value ret, boolean isReturn) throws Exception {
        if (steps.size() >= maxSteps) return;
        Map<Integer, String> heap = new LinkedHashMap<>();
        budget = 1500;
        memo.clear();
        path.clear();
        StringBuilder v = new StringBuilder("{");
        boolean first = true;
        ObjectReference self = f.thisObject();
        if (self != null && !instanceFields(self.referenceType()).isEmpty()) {
            v.append("\"this\":").append(val(self, heap, 0));
            first = false;
        }
        List<LocalVariable> lv;
        try { lv = f.visibleVariables(); } catch (AbsentInformationException e) { lv = List.of(); }
        for (LocalVariable x : lv) {
            if (!first) v.append(",");
            v.append(str(x.name())).append(":").append(val(f.getValue(x), heap, 0));
            first = false;
        }
        v.append("}");
        if (fs.size() > 1) {  // in a helper or a recursive call, keep drawing the lists and trees the first call holds
            StackFrame top = fs.get(0);
            try { for (LocalVariable x : top.visibleVariables()) { Value y = top.getValue(x); if (y instanceof ObjectReference o && isNode(o)) val(y, heap, 0); } }
            catch (AbsentInformationException e) { /* compiled without -g */ }
        }
        StringBuilder s = new StringBuilder("{\"e\":\"").append(ev).append("\",\"l\":").append(f.location().lineNumber())
            .append(",\"fn\":").append(str(stack.isEmpty() ? "" : stack.get(stack.size() - 1))).append(",\"st\":[");
        for (int i = 0; i < stack.size(); i++) { if (i > 0) s.append(","); s.append(str(stack.get(i))); }
        s.append("],\"v\":").append(v);
        if (isReturn) s.append(",\"r\":").append(ret == null ? "null" : val(ret, heap, 0));
        if (!heap.isEmpty()) {
            s.append(",\"h\":{");
            boolean hf = true;
            for (var e : heap.entrySet()) { if (!hf) s.append(","); s.append("\"").append(e.getKey()).append("\":").append(e.getValue()); hf = false; }
            s.append("}");
        }
        steps.add(s.append("}").toString());
    }

    static final Map<ReferenceType, List<Field>> fieldsOf = new HashMap<>();
    static final Map<Long, String> memo = new HashMap<>();   // objects already written in this step
    static final Set<Long> path = new HashSet<>();           // objects being written now: meeting one again is a cycle

    static List<Field> instanceFields(ReferenceType rt) {
        List<Field> have = fieldsOf.get(rt);
        if (have != null) return have;
        List<Field> out = new ArrayList<>();
        fieldsOf.put(rt, out);
        for (Field x : rt.allFields()) if (!x.isStatic() && !x.isSynthetic() && !isLib(x.declaringType().name())) out.add(x);
        return out;
    }

    // ---------------------------------------------------------------- values, in harness.Snap's JSON shapes

    static final Set<String> BOXED = Set.of("java.lang.Integer", "java.lang.Long", "java.lang.Double", "java.lang.Float",
        "java.lang.Short", "java.lang.Byte", "java.lang.Boolean", "java.lang.Character");
    static final Map<String, String> NODE = Map.of("judge.ListNode", "ln", "judge.TreeNode", "tn", "judge.RandomNode", "rn",
        "judge.NextNode", "xn", "judge.GraphNode", "gn", "judge.QuadNode", "qn");

    static boolean isNode(ObjectReference o) { return NODE.containsKey(o.referenceType().name()); }
    static boolean isLib(String cn) { return cn.startsWith("java.") || cn.startsWith("jdk.") || cn.startsWith("sun.") || cn.startsWith("javax.") || cn.startsWith("com.sun.") || cn.startsWith("judge."); }
    static String simple(String n) { int i = n.lastIndexOf('.'); n = i >= 0 ? n.substring(i + 1) : n; return n.replace('$', '.'); }
    static int nid(ObjectReference o) { return ids.computeIfAbsent(o.uniqueID(), k -> ids.size() + 1); }

    static Value field(ObjectReference o, String name) {
        Field f = o.referenceType().fieldByName(name);
        return f == null ? null : o.getValue(f);
    }

    static int intField(ObjectReference o, String name) { Value v = field(o, name); return v instanceof IntegerValue i ? i.value() : 0; }

    static String num(double d) {
        if (Double.isNaN(d)) return "{\"_\":\"num\",\"v\":\"nan\"}";
        if (Double.isInfinite(d)) return "{\"_\":\"num\",\"v\":\"" + (d > 0 ? "inf" : "-inf") + "\"}";
        return Double.toString(d);
    }

    static String prim(Value v) {
        if (v == null) return "null";
        if (v instanceof BooleanValue b) return String.valueOf(b.value());
        if (v instanceof CharValue c) return str(String.valueOf(c.value()));
        if (v instanceof LongValue l) return Math.abs(l.value()) < (1L << 53) ? String.valueOf(l.value()) : "{\"_\":\"num\",\"v\":\"" + l.value() + "\"}";
        if (v instanceof IntegerValue || v instanceof ShortValue || v instanceof ByteValue) return v.toString();
        if (v instanceof DoubleValue d) return num(d.value());
        if (v instanceof FloatValue d) return num(d.value());
        return null;
    }

    static String text(String s) { return str(s.length() <= 200 ? s : s.substring(0, 200) + "…"); }

    static String val(Value v, Map<Integer, String> heap, int depth) {
        String p = prim(v);
        if (p != null) return p;
        if (v instanceof StringReference s) return text(s.value());
        ObjectReference o = (ObjectReference) v;
        String tn = o.referenceType().name();
        if (BOXED.contains(tn)) return prim(field(o, "value"));
        if (NODE.containsKey(tn)) {
            if (heap != null) nodes(o, heap);
            return "{\"_\":\"" + NODE.get(tn) + "\",\"id\":" + nid(o) + "}";
        }
        if (tn.equals("java.lang.StringBuilder") || tn.equals("java.lang.StringBuffer")) return text(builder(o));
        budget--;
        if (depth > 12 || budget < 0) return "{\"_\":\"more\",\"t\":" + str(simple(tn)) + "}";
        if (o instanceof ArrayReference ar) {
            int n = ar.length();
            return seq("list", n, n == 0 ? List.of() : ar.getValues(0, Math.min(n, ITEMS)), heap, depth);
        }
        switch (tn) {
            case "java.util.ArrayList", "java.util.Vector", "java.util.Stack" -> {
                int n = tn.equals("java.util.ArrayList") ? intField(o, "size") : intField(o, "elementCount");
                ArrayReference data = (ArrayReference) field(o, "elementData");
                return seq("list", n, n == 0 ? List.of() : data.getValues(0, Math.min(n, ITEMS)), heap, depth);
            }
            case "java.util.LinkedList" -> {
                List<Value> items = new ArrayList<>();
                for (ObjectReference x = (ObjectReference) field(o, "first"); x != null && items.size() < ITEMS; x = (ObjectReference) field(x, "next")) items.add(field(x, "item"));
                return seq("deque", intField(o, "size"), items, heap, depth);
            }
            case "java.util.ArrayDeque" -> {  // front first
                ArrayReference data = (ArrayReference) field(o, "elements");
                int head = intField(o, "head"), tail = intField(o, "tail"), cap = data.length();
                List<Value> items = new ArrayList<>();
                int n = (tail - head + cap) % cap;
                for (int i = head; i != tail && items.size() < ITEMS; i = (i + 1) % cap) items.add(data.getValue(i));
                return seq("deque", n, items, heap, depth);
            }
            case "java.util.PriorityQueue" -> {  // heap order, as Python's heapq list shows it
                int n = intField(o, "size");
                ArrayReference data = (ArrayReference) field(o, "queue");
                return seq("list", n, n == 0 ? List.of() : data.getValues(0, Math.min(n, ITEMS)), heap, depth);
            }
            case "java.util.HashMap", "java.util.LinkedHashMap", "java.util.TreeMap" -> {
                List<Value[]> es = entries(o);
                StringBuilder b = new StringBuilder("{\"_\":\"dict\",\"n\":" + es.size() + ",\"id\":" + nid(o) + ",\"v\":[");
                for (int i = 0; i < es.size() && i < ITEMS; i++) {
                    if (i > 0) b.append(",");
                    b.append("[").append(val(es.get(i)[0], heap, depth + 1)).append(",").append(val(es.get(i)[1], heap, depth + 1)).append("]");
                }
                return b.append("]}").toString();
            }
            case "java.util.HashSet", "java.util.LinkedHashSet", "java.util.TreeSet" -> {
                List<Value[]> es = entries((ObjectReference) field(o, tn.equals("java.util.TreeSet") ? "m" : "map"));
                List<String> items = new ArrayList<>();
                for (int i = 0; i < es.size() && i < ITEMS * 4; i++) items.add(val(es.get(i)[0], heap, depth + 1));
                items.sort(JudgeTrace::order);  // Python draws a set sorted
                if (items.size() > ITEMS) items = items.subList(0, ITEMS);
                return "{\"_\":\"set\",\"n\":" + es.size() + ",\"v\":[" + String.join(",", items) + "]}";
            }
            default -> { }
        }
        if (tn.startsWith(pkg) || tn.startsWith("java.lang.Record")) {
            long key = o.uniqueID();
            String done = memo.get(key);
            if (done != null) return done;
            if (!path.add(key)) return "{\"_\":\"more\",\"t\":" + str(simple(tn)) + "}";
            StringBuilder b = new StringBuilder("{\"_\":\"obj\",\"cls\":" + str(simple(tn)) + ",\"id\":" + nid(o) + ",\"v\":{");
            boolean first = true;
            for (Field x : instanceFields(o.referenceType())) {
                if (!first) b.append(",");
                b.append(str(x.name())).append(":").append(val(o.getValue(x), heap, depth + 1));
                first = false;
            }
            path.remove(key);
            String out = b.append("}}").toString();
            memo.put(key, out);
            return out;
        }
        return "{\"_\":\"more\",\"t\":" + str(simple(tn)) + "}";
    }

    /* numbers by value, then text: the order Python's sorted() gives a set of numbers or of strings */
    static int order(String a, String b) {
        try { return Double.compare(Double.parseDouble(a), Double.parseDouble(b)); }
        catch (NumberFormatException e) { return a.compareTo(b); }
    }

    static String seq(String t, int n, List<Value> items, Map<Integer, String> heap, int depth) {
        StringBuilder b = new StringBuilder("{\"_\":\"" + t + "\",\"n\":" + n + ",\"v\":[");
        for (int i = 0; i < items.size(); i++) { if (i > 0) b.append(","); b.append(val(items.get(i), heap, depth + 1)); }
        return b.append("]}").toString();
    }

    static List<Value[]> entries(ObjectReference map) {
        List<Value[]> out = new ArrayList<>();
        if (map == null) return out;
        String mt = map.referenceType().name();
        if (mt.equals("java.util.LinkedHashMap")) {
            for (ObjectReference n = (ObjectReference) field(map, "head"); n != null && out.size() < ITEMS * 4; n = (ObjectReference) field(n, "after"))
                out.add(new Value[]{field(n, "key"), field(n, "value")});
        } else if (mt.equals("java.util.TreeMap")) {
            walk((ObjectReference) field(map, "root"), out);
        } else if (mt.equals("java.util.HashMap")) {
            ArrayReference table = (ArrayReference) field(map, "table");
            if (table != null) for (Value b : table.getValues()) {
                for (ObjectReference n = (ObjectReference) b; n != null && out.size() < ITEMS * 4; n = (ObjectReference) field(n, "next"))
                    out.add(new Value[]{field(n, "key"), field(n, "value")});
            }
        }
        return out;
    }

    static void walk(ObjectReference n, List<Value[]> out) {
        if (n == null || out.size() >= ITEMS * 4) return;
        walk((ObjectReference) field(n, "left"), out);
        out.add(new Value[]{field(n, "key"), field(n, "value")});
        walk((ObjectReference) field(n, "right"), out);
    }

    static String builder(ObjectReference o) {
        int count = intField(o, "count");
        ArrayReference data = (ArrayReference) field(o, "value");
        Value coder = field(o, "coder");
        boolean latin = !(coder instanceof ByteValue c) || c.value() == 0;
        StringBuilder t = new StringBuilder();
        int n = Math.min(count, 201);
        if (n == 0) return "";
        List<Value> bytes = data.getValues(0, latin ? n : 2 * n);
        for (int i = 0; i < n; i++) {
            if (latin) t.append((char) (((ByteValue) bytes.get(i)).value() & 0xff));
            else t.append((char) ((((ByteValue) bytes.get(2 * i)).value() & 0xff) | ((((ByteValue) bytes.get(2 * i + 1)).value() & 0xff) << 8)));
        }
        return t.toString();
    }

    /* the nodes a list, tree or graph is made of, by id, as harness.Snap.nodes draws them */
    static void nodes(ObjectReference root, Map<Integer, String> heap) {
        Deque<ObjectReference> todo = new ArrayDeque<>(List.of(root));
        while (!todo.isEmpty() && heap.size() < NODES) {
            ObjectReference o = todo.pop();
            int i = nid(o);
            if (heap.containsKey(i)) continue;
            String tn = o.referenceType().name(), kind = NODE.get(tn);
            String val = prim(field(o, "val"));
            switch (kind) {
                case "ln" -> { ObjectReference nx = ref(o, "next", tn); heap.put(i, "[" + val + "," + id(nx) + "]"); if (nx != null) todo.push(nx); }
                case "tn" -> {
                    ObjectReference l = ref(o, "left", tn), r = ref(o, "right", tn);
                    heap.put(i, "[" + val + "," + id(l) + "," + id(r) + "]");
                    if (r != null) todo.push(r);
                    if (l != null) todo.push(l);
                }
                case "rn" -> {
                    ObjectReference n = ref(o, "next", tn), r = ref(o, "random", tn);
                    heap.put(i, "{\"k\":\"r\",\"v\":" + val + ",\"n\":" + id(n) + ",\"r\":" + id(r) + "}");
                    if (n != null) todo.push(n);
                    if (r != null) todo.push(r);
                }
                case "xn" -> {
                    ObjectReference l = ref(o, "left", tn), r = ref(o, "right", tn), n = ref(o, "next", tn);
                    heap.put(i, "{\"k\":\"x\",\"v\":" + val + ",\"l\":" + id(l) + ",\"r\":" + id(r) + ",\"n\":" + id(n) + "}");
                    for (ObjectReference c : new ObjectReference[]{n, r, l}) if (c != null) todo.push(c);
                }
                case "gn" -> {
                    List<ObjectReference> ns = new ArrayList<>();
                    Value lst = field(o, "neighbors");
                    if (lst instanceof ObjectReference lo && lo.referenceType().name().equals("java.util.ArrayList")) {
                        int n = intField(lo, "size");
                        ArrayReference data = (ArrayReference) field(lo, "elementData");
                        for (int k = 0; k < n; k++) if (data.getValue(k) instanceof ObjectReference c && c.referenceType().name().equals(tn)) ns.add(c);
                    }
                    StringBuilder e = new StringBuilder();
                    for (ObjectReference c : ns) { if (e.length() > 0) e.append(","); e.append(nid(c)); }
                    heap.put(i, "{\"k\":\"g\",\"v\":" + val + ",\"e\":[" + e + "]}");
                    for (ObjectReference c : ns) todo.push(c);
                }
                default -> {  // quad tree
                    ObjectReference[] kids = {ref(o, "topLeft", tn), ref(o, "topRight", tn), ref(o, "bottomLeft", tn), ref(o, "bottomRight", tn)};
                    heap.put(i, "{\"k\":\"q\",\"v\":" + val + ",\"leaf\":" + prim(field(o, "isLeaf")) + ",\"c\":[" + id(kids[0]) + "," + id(kids[1]) + "," + id(kids[2]) + "," + id(kids[3]) + "]}");
                    for (ObjectReference c : kids) if (c != null) todo.push(c);
                }
            }
        }
    }

    static ObjectReference ref(ObjectReference o, String name, String type) {
        Value v = field(o, name);
        return v instanceof ObjectReference r && r.referenceType().name().equals(type) ? r : null;
    }

    static String id(ObjectReference o) { return o == null ? "null" : String.valueOf(nid(o)); }

    static String str(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                default -> { if (c < 0x20 || c == 0x2028 || c == 0x2029) b.append(String.format("\\u%04x", (int) c)); else b.append(c); }
            }
        }
        return b.append("\"").toString();
    }
}
