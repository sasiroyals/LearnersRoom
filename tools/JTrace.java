/*
 * Record what a Java program does, one line at a time, for the lesson player.
 *
 *   javac -g -d out Main.java
 *   java tools/JTrace.java out Main     prints the trace as JSON
 *
 * It starts the program under the Java debugger (JDI), stops before every
 * line of the lesson's own classes, and writes down the call frames, the
 * variables in each frame, the objects they point at, and the output so far.
 * The JSON has the same shape as tools/trace_py.py makes for Python.
 */
import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.io.*;
import java.util.*;

public class JTrace {
    static final int MAX_STEPS = 400;
    static final StringBuilder out = new StringBuilder();
    static final List<String> steps = new ArrayList<>();
    static final Map<Long, Integer> ids = new HashMap<>();
    static InputStream progOut;
    static final Map<Integer, Integer> lastLine = new HashMap<>();
    static int lastDepth = 0;
    static String caught = null;
    static String raised = null;  // set while emitting the step where an exception leaves a frame  // an exception that the lesson's own code is about to catch

    public static void main(String[] args) throws Exception {
        String cp = args[0], main = args[1];
        LaunchingConnector lc = Bootstrap.virtualMachineManager().defaultConnector();
        Map<String, Connector.Argument> a = lc.defaultArguments();
        a.get("main").setValue(main);
        a.get("options").setValue("-cp " + cp + " -Xint");
        VirtualMachine vm = lc.launch(a);
        Process p = vm.process();
        progOut = p.getInputStream();
        if (args.length > 2) {  // what the student "types" is fed to System.in
            OutputStream in = p.getOutputStream();
            in.write(java.nio.file.Files.readAllBytes(java.nio.file.Path.of(args[2])));
            in.flush();
            in.close();
        }
        EventRequestManager erm = vm.eventRequestManager();
        ClassPrepareRequest cpr = erm.createClassPrepareRequest();
        cpr.addClassFilter(main);
        cpr.enable();
        EventQueue q = vm.eventQueue();
        boolean done = false;
        while (!done) {
            EventSet set;
            try { set = q.remove(); } catch (VMDisconnectedException e) { break; }
            for (Event ev : set) {
                if (ev instanceof ClassPrepareEvent cpe) {
                    ReferenceType rt = cpe.referenceType();
                    Method m = rt.methodsByName("main").get(0);
                    BreakpointRequest br = erm.createBreakpointRequest(m.location());
                    br.enable();
                    MethodExitRequest mx = erm.createMethodExitRequest();
                    for (String ex : new String[]{"java.*", "javax.*", "sun.*", "jdk.*", "com.sun.*"}) mx.addClassExclusionFilter(ex);
                    mx.enable();
                } else if (ev instanceof BreakpointEvent be) {
                    StepRequest sr = erm.createStepRequest(be.thread(), StepRequest.STEP_LINE, StepRequest.STEP_INTO);
                    for (String ex : new String[]{"java.*", "javax.*", "sun.*", "jdk.*", "com.sun.*"}) sr.addClassExclusionFilter(ex);
                    sr.enable();
                    ExceptionRequest xr = erm.createExceptionRequest(null, true, true);
                    xr.enable();
                    onLine(be.thread(), be.location());
                } else if (ev instanceof ExceptionEvent xe) {
                    Location c = xe.catchLocation();
                    List<StackFrame> fs = userFrames(xe.thread());
                    if (!fs.isEmpty() && (c == null || !isLib(c.declaringType().name()))) {
                        ObjectReference x = xe.exception();
                        Value msg = field(x, "detailMessage");
                        String name = simple(x.referenceType().name()) + (msg instanceof StringReference sm ? ": " + sm.value() : "");
                        StackFrame top = fs.get(fs.size() - 1);
                        boolean here = c != null && c.method().equals(top.location().method());
                        if (!here && fs.size() > 1) {  // the error leaves this frame: show the line it came from
                            raised = name;
                            Integer callerLine = lastLine.get(fs.size() - 1);
                            emit(xe.thread(), "line", top.location().lineNumber(), callerLine == null ? -1 : callerLine, null, fs);
                            raised = null;
                        }
                        if (c != null) caught = name;
                    }
                } else if (ev instanceof StepEvent se) {
                    onLine(se.thread(), se.location());
                } else if (ev instanceof MethodExitEvent me) {
                    onExit(me.thread(), me.method(), me.returnValue());
                } else if (ev instanceof VMDeathEvent || ev instanceof VMDisconnectEvent) {
                    done = true;
                }
                if (steps.size() > MAX_STEPS) { vm.exit(1); throw new RuntimeException("too many steps"); }
            }
            if (!done) set.resume();
        }
        p.waitFor();
        readOut();
        String err = new String(p.getErrorStream().readAllBytes()).replaceAll("(?m)^Picked up .*\\R", "");
        System.out.println("{\"steps\":[" + String.join(",\n", steps) + "],\"err\":" + str(err) + "}");
    }

    static void readOut() throws IOException {
        int n = progOut.available();
        if (n > 0) out.append(new String(progOut.readNBytes(n)));
    }

    static List<StackFrame> userFrames(ThreadReference t) throws Exception {
        List<StackFrame> fs = new ArrayList<>(t.frames());
        Collections.reverse(fs);
        List<StackFrame> keep = new ArrayList<>();
        for (StackFrame f : fs) {
            String cn = f.location().declaringType().name();
            if (!(cn.startsWith("java.") || cn.startsWith("jdk.") || cn.startsWith("sun.")) && !f.location().method().name().startsWith("lambda$") && !cn.contains("$$Lambda")) keep.add(f);
        }
        return keep;
    }

    static void onLine(ThreadReference t, Location loc) throws Exception {
        if (loc.method().isStaticInitializer() || loc.method().name().startsWith("lambda$") || loc.declaringType().name().contains("$$Lambda")) return;  // a lambda runs as part of its line
        List<StackFrame> fs = userFrames(t);
        int depth = fs.size();
        int line = loc.lineNumber();
        if (depth > lastDepth && lastDepth > 0) {
            int callerLine = lastLine.getOrDefault(lastDepth, line);
            emit(t, "call", callerLine, line, null, fs);
            lastLine.put(depth, line);
        } else if (depth < lastDepth) {
            // back in the caller, part way through the line that made the call
            for (int d = depth + 1; d <= lastDepth; d++) lastLine.remove(d);
            Integer prev = lastLine.get(depth);
            if (prev != null && prev != line) emit(t, "line", prev, line, null, fs);
            lastLine.put(depth, line);
        } else {
            Integer prev = lastLine.get(depth);
            if (prev != null && prev != line) emit(t, "line", prev, line, null, fs);
            lastLine.put(depth, line);
        }
        lastDepth = depth;
    }

    static void onExit(ThreadReference t, Method m, Value rv) throws Exception {
        if (m.isStaticInitializer() || m.name().startsWith("lambda$") || m.declaringType().name().contains("$$Lambda")) return;
        List<StackFrame> fs = userFrames(t);
        int depth = fs.size();
        Integer prev = lastLine.get(depth);
        if (prev == null) return;
        Integer callerLine = lastLine.get(depth - 1);
        if (depth == 1) {
            emit(t, "end", prev, -1, null, fs);
        } else {
            boolean ctor = m.isConstructor() || m.returnTypeName().equals("void");
            emit(t, "return", prev, callerLine == null ? -1 : callerLine, ctor ? null : rv, fs);
        }
        lastLine.remove(depth);
        lastDepth = depth - 1;
    }

    // ---------- snapshot ----------
    static void emit(ThreadReference t, String evName, int line, int next, Value ret, List<StackFrame> fs) throws Exception {
        readOut();
        Map<Integer, String> heap = new LinkedHashMap<>();
        StringBuilder frames = new StringBuilder("[");
        for (int i = 0; i < fs.size(); i++) {
            StackFrame f = fs.get(i);
            Method m = f.location().method();
            String name = m.isConstructor() ? "new " + simple(m.declaringType().name()) : m.name();
            StringBuilder vars = new StringBuilder("[");
            boolean first = true;
            ObjectReference self = f.thisObject();
            if (self != null) {
                vars.append("[\"this\",").append(val(self, heap, 0)).append("]");
                first = false;
            }
            List<LocalVariable> lv;
            try { lv = f.visibleVariables(); } catch (AbsentInformationException e) { lv = List.of(); }
            for (LocalVariable v : lv) {
                if (v.name().equals("args") && m.name().equals("main")) continue;
                if (!first) vars.append(",");
                vars.append("[").append(str(v.name())).append(",").append(val(f.getValue(v), heap, 0)).append("]");
                first = false;
            }
            vars.append("]");
            if (i > 0) frames.append(",");
            frames.append("{\"name\":").append(str(name)).append(",\"vars\":").append(vars);
            if (i == fs.size() - 1 && ret != null) frames.append(",\"ret\":").append(val(ret, heap, 0));
            frames.append("}");
        }
        frames.append("]");
        // static fields live on the class: draw each loaded lesson class that has some, as a class box
        for (ReferenceType rt : t.virtualMachine().allClasses()) {
            if (isLib(rt.name()) || rt.name().contains("$$") || !rt.isPrepared()) continue;
            StringBuilder sf = new StringBuilder("[");
            boolean any = false;
            for (Field f : rt.fields()) {
                if (!f.isStatic() || f.isSynthetic() || f.isEnumConstant()) continue;
                if (any) sf.append(",");
                sf.append("[").append(str(f.name())).append(",").append(val(rt.getValue(f), heap, 0)).append("]");
                any = true;
            }
            if (!any) continue;
            int r = ref(rt.classObject());
            heap.put(r, "{\"t\":\"class\",\"name\":" + str(simple(rt.name())) + ",\"fields\":" + sf + "],\"methods\":[],\"base\":null}");
        }
        StringBuilder h = new StringBuilder("{");
        boolean first = true;
        for (var e : heap.entrySet()) {
            if (!first) h.append(",");
            h.append("\"").append(e.getKey()).append("\":").append(e.getValue());
            first = false;
        }
        h.append("}");
        steps.add("{\"ev\":" + str(evName) + ",\"line\":" + line + ",\"next\":" + (next < 0 ? "null" : String.valueOf(next))
            + ",\"frames\":" + frames + ",\"heap\":" + h + ",\"out\":" + str(out.toString())
            + (raised != null ? ",\"raised\":" + str(raised) : caught != null && evName.equals("line") ? ",\"caught\":" + str(caught) : "") + "}");
        if (evName.equals("line") && raised == null) caught = null;
    }

    static boolean isLib(String cn) { return cn.startsWith("java.") || cn.startsWith("jdk.") || cn.startsWith("sun.") || cn.startsWith("javax.") || cn.startsWith("com.sun."); }

    static String simple(String n) { int i = n.lastIndexOf('.'); n = i >= 0 ? n.substring(i + 1) : n; return n.replace('$', '.'); }

    static int ref(ObjectReference o) { return ids.computeIfAbsent(o.uniqueID(), k -> ids.size() + 1); }

    static Value field(ObjectReference o, String name) {
        Field f = o.referenceType().fieldByName(name);
        return f == null ? null : o.getValue(f);
    }

    static String prim(Value v) {
        if (v == null) return "{\"p\":\"null\"}";
        if (v instanceof CharValue c) return "{\"p\":" + str("'" + c.value() + "'") + "}";
        if (v instanceof PrimitiveValue) return "{\"p\":" + str(v.toString()) + "}";
        return null;
    }

    static final Set<String> BOXED = Set.of("java.lang.Integer", "java.lang.Long", "java.lang.Double", "java.lang.Float",
        "java.lang.Short", "java.lang.Byte", "java.lang.Boolean", "java.lang.Character");

    static String val(Value v, Map<Integer, String> heap, int depth) {
        String p = prim(v);
        if (p != null) return p;
        if (v instanceof StringReference s) return "{\"p\":" + str("\"" + s.value() + "\"") + "}";
        ObjectReference o = (ObjectReference) v;
        String tn = o.referenceType().name();
        if (BOXED.contains(tn)) {
            Value inner = field(o, "value");
            String ps = prim(inner);
            return ps;
        }
        int r = ref(o);
        if (!heap.containsKey(r) && depth < 8) {
            heap.put(r, "null");
            heap.put(r, obj(o, tn, heap, depth + 1));
        }
        return "{\"r\":" + r + "}";
    }

    static String list(List<Value> items, Map<Integer, String> heap, int depth) {
        StringBuilder b = new StringBuilder("[");
        for (int i = 0; i < items.size(); i++) { if (i > 0) b.append(","); b.append(val(items.get(i), heap, depth)); }
        return b.append("]").toString();
    }

    static String obj(ObjectReference o, String tn, Map<Integer, String> heap, int depth) {
        if (o instanceof ArrayReference ar) {
            String et = simple(((ArrayType) ar.referenceType()).componentTypeName());
            return "{\"t\":\"array\",\"cls\":" + str(et + "[]") + ",\"items\":" + list(ar.getValues(), heap, depth) + "}";
        }
        if (tn.equals("java.util.ArrayList") || tn.equals("java.util.LinkedList")) {
            List<Value> items = new ArrayList<>();
            if (tn.equals("java.util.ArrayList")) {
                int size = ((IntegerValue) field(o, "size")).value();
                ArrayReference data = (ArrayReference) field(o, "elementData");
                for (int i = 0; i < size; i++) items.add(data.getValue(i));
            } else {
                ObjectReference n = (ObjectReference) field(o, "first");
                while (n != null) { items.add(field(n, "item")); n = (ObjectReference) field(n, "next"); }
            }
            return "{\"t\":\"list\",\"cls\":" + str(simple(tn)) + ",\"items\":" + list(items, heap, depth) + "}";
        }
        if (tn.equals("java.util.HashMap") || tn.equals("java.util.LinkedHashMap") || tn.equals("java.util.TreeMap")
            || tn.equals("java.util.HashSet") || tn.equals("java.util.LinkedHashSet")) {
            boolean isSet = tn.endsWith("Set");
            ObjectReference map = isSet ? (ObjectReference) field(o, "map") : o;
            List<Value[]> entries = new ArrayList<>();
            String mt = map.referenceType().name();
            if (mt.equals("java.util.LinkedHashMap")) {
                ObjectReference n = (ObjectReference) field(map, "head");
                while (n != null) { entries.add(new Value[]{field(n, "key"), field(n, "value")}); n = (ObjectReference) field(n, "after"); }
            } else if (mt.equals("java.util.TreeMap")) {
                walkTree((ObjectReference) field(map, "root"), entries);
            } else {
                ArrayReference table = (ArrayReference) field(map, "table");
                if (table != null) for (Value b : table.getValues()) {
                    ObjectReference n = (ObjectReference) b;
                    while (n != null) { entries.add(new Value[]{field(n, "key"), field(n, "value")}); n = (ObjectReference) field(n, "next"); }
                }
            }
            StringBuilder b = new StringBuilder();
            if (isSet) {
                List<Value> ks = new ArrayList<>();
                for (Value[] e : entries) ks.add(e[0]);
                return "{\"t\":\"set\",\"cls\":" + str(simple(tn)) + ",\"items\":" + list(ks, heap, depth) + "}";
            }
            b.append("[");
            for (int i = 0; i < entries.size(); i++) {
                if (i > 0) b.append(",");
                b.append("[").append(val(entries.get(i)[0], heap, depth)).append(",").append(val(entries.get(i)[1], heap, depth)).append("]");
            }
            b.append("]");
            return "{\"t\":\"dict\",\"cls\":" + str(simple(tn)) + ",\"entries\":" + b + "}";
        }
        if (tn.equals("java.lang.StringBuilder") || tn.equals("java.lang.StringBuffer")) {  // show the text it holds so far
            int count = ((IntegerValue) field(o, "count")).value();
            ArrayReference data = (ArrayReference) field(o, "value");
            boolean latin = ((ByteValue) field(o, "coder")).value() == 0;
            StringBuilder t = new StringBuilder();
            for (int i = 0; i < count; i++) {
                if (latin) t.append((char) (((ByteValue) data.getValue(i)).value() & 0xff));
                else t.append((char) ((((ByteValue) data.getValue(2 * i)).value() & 0xff) | ((((ByteValue) data.getValue(2 * i + 1)).value() & 0xff) << 8)));
            }
            return "{\"t\":\"obj\",\"cls\":" + str(simple(tn)) + ",\"fields\":[[\"text\",{\"p\":" + str("\"" + t + "\"") + "}]]}";
        }
        if (tn.equals("java.util.ArrayDeque")) {  // front of the queue first
            ArrayReference data = (ArrayReference) field(o, "elements");
            int head = ((IntegerValue) field(o, "head")).value(), tail = ((IntegerValue) field(o, "tail")).value(), n = data.length();
            List<Value> items = new ArrayList<>();
            for (int i = head; i != tail; i = (i + 1) % n) items.add(data.getValue(i));
            return "{\"t\":\"list\",\"cls\":\"ArrayDeque\",\"items\":" + list(items, heap, depth) + "}";
        }
        if (tn.contains("$$Lambda")) return "{\"t\":\"func\",\"name\":\"lambda\"}";
        if (tn.startsWith("java.") || tn.startsWith("jdk.")) {
            return "{\"t\":\"other\",\"text\":" + str(simple(tn)) + "}";
        }
        StringBuilder b = new StringBuilder("[");
        boolean first = true;
        ReferenceType rt = o.referenceType();
        List<String> chain = new ArrayList<>();
        for (Field f : rt.allFields()) {
            if (f.isStatic() || f.isSynthetic()) continue;
            boolean lib = isLib(f.declaringType().name());
            if (lib && !f.name().equals("detailMessage")) continue;  // a library parent's insides (e.g. Throwable's stack trace) are noise
            if (!first) b.append(",");
            b.append("[").append(str(lib ? "message" : f.name())).append(",").append(val(o.getValue(f), heap, depth)).append("]");
            first = false;
        }
        b.append("]");
        String base = null;
        if (rt instanceof ClassType ct && ct.superclass() != null && !ct.superclass().name().equals("java.lang.Object")
            && !ct.superclass().name().startsWith("java.")) base = simple(ct.superclass().name());
        boolean isRecord = rt instanceof ClassType ct2 && ct2.superclass() != null && ct2.superclass().name().equals("java.lang.Record");
        boolean isEnum = rt instanceof ClassType ct3 && ct3.superclass() != null && ct3.superclass().name().equals("java.lang.Enum");
        if (isEnum) {
            Value nm = field(o, "name");
            return "{\"t\":\"enum\",\"cls\":" + str(simple(tn)) + ",\"text\":" + str(((StringReference) nm).value()) + "}";
        }
        return "{\"t\":\"obj\",\"cls\":" + str(simple(tn)) + ",\"fields\":" + b + (base != null ? ",\"base\":" + str(base) : "")
            + (isRecord ? ",\"record\":true" : "") + "}";
    }

    static void walkTree(ObjectReference n, List<Value[]> out) {
        if (n == null) return;
        walkTree((ObjectReference) field(n, "left"), out);
        out.add(new Value[]{field(n, "key"), field(n, "value")});
        walkTree((ObjectReference) field(n, "right"), out);
    }

    static String str(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                default -> { if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c); }
            }
        }
        return b.append("\"").toString();
    }
}
