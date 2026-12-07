package judge;

import java.util.*;

public class GraphNode {
    public int val;
    public List<GraphNode> neighbors = new ArrayList<>();
    public GraphNode() {}
    public GraphNode(int val) { this.val = val; }
    public GraphNode(int val, List<GraphNode> neighbors) { this.val = val; this.neighbors = neighbors; }
}
