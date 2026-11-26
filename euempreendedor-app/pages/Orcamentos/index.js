import React, { useState, useCallback } from "react";
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    Alert,
    RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import Feather from "@expo/vector-icons/Feather";
import Ionicons from "@expo/vector-icons/Ionicons";

import SearchInput from "../../components/searchInput";
import SegmentedTabs from "../../components/segmentedTabs";
import OrcamentoCard from "../../components/orcamentoCard";
import LabeledInput from "../../components/labeledInput";
import ItemCard from "../../components/itemCard";
import AddItemButton from "../../components/addItemButton";
import ButtonPrimary from "../../components/buttons/buttonPrimary";
import api from "../../services/api";

const TABS = ["Todos", "Pendentes", "Aprovados"];
const TAB_STATUS = { Pendentes: "PENDENTE", Aprovados: "APROVADO" };

const parseValor = (texto) => {
    if (!texto) return 0;
    const limpo = String(texto).replace(/\./g, "").replace(",", ".");
    const numero = parseFloat(limpo);
    return isNaN(numero) ? 0 : numero;
};

const parseDataParaApi = (dataBr) => {
    const limpo = (dataBr || "").trim();
    if (!limpo) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return limpo;
    const partes = limpo.split("/");
    if (partes.length === 3 && partes[0].length === 2 && partes[1].length === 2 && partes[2].length === 4) {
        return `${partes[2]}-${partes[1]}-${partes[0]}`;
    }
    return "INVALIDA";
};

export default function Orcamentos({ navigation }) {
    const [orcamentos, setOrcamentos] = useState([]);
    const [busca, setBusca] = useState("");
    const [aba, setAba] = useState("Todos");
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Estados do Modal de Edição de Orçamento
    const [modalVisible, setModalVisible] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [orcamentoEmEdicao, setOrcamentoEmEdicao] = useState(null);
    const [validadeEdicao, setValidadeEdicao] = useState("");
    const [itensEdicao, setItensEdicao] = useState([]);
    const [observacoesEdicao, setObservacoesEdicao] = useState("");

    const carregarOrcamentos = async () => {
        try {
            setLoading(true);
            const data = await api.get("/orcamentos/");
            const lista = Array.isArray(data) ? data : (data.results || []);
            setOrcamentos(lista);
        } catch (error) {
            Alert.alert("Erro", "Não foi possível carregar os orçamentos: " + error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            carregarOrcamentos();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        carregarOrcamentos();
    };

    const formatMoeda = (valor) => {
        return "R$ " + (Number(valor) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const formatDataExibicao = (dataStr) => {
        if (!dataStr) return "";
        try {
            const apenasData = String(dataStr).split("T")[0];
            const [ano, mes, dia] = apenasData.split("-");
            return `${dia}/${mes}/${ano}`;
        } catch {
            return dataStr;
        }
    };

    const fecharModal = () => {
        setModalVisible(false);
        setOrcamentoEmEdicao(null);
        setValidadeEdicao("");
        setItensEdicao([]);
        setObservacoesEdicao("");
    };

    const abrirModoEdicao = (orcamento) => {
        setOrcamentoEmEdicao(orcamento);
        setValidadeEdicao(formatDataExibicao(orcamento.validade));
        setObservacoesEdicao(
            (orcamento.notas || [])
                .map((n) => n.texto)
                .filter(Boolean)
                .join("\n")
        );

        const itensFormatados = (orcamento.itens || []).map((it, idx) => ({
            id: String(it.id || idx + 1),
            descricao: it.descricao || "",
            valor: Number(it.valor || 0).toFixed(2).replace(".", ","),
        }));

        setItensEdicao(
            itensFormatados.length > 0
                ? itensFormatados
                : [{ id: String(Date.now()), descricao: "", valor: "" }]
        );
        setModalVisible(true);
    };

    const addItemEdicao = () => {
        setItensEdicao([...itensEdicao, { id: String(Date.now()), descricao: "", valor: "" }]);
    };

    const updateItemEdicao = (id, campo, valor) => {
        setItensEdicao(itensEdicao.map((it) => (it.id === id ? { ...it, [campo]: valor } : it)));
    };

    const removeItemEdicao = (id) => {
        if (itensEdicao.length === 1) {
            Alert.alert("Atenção", "O orçamento precisa de pelo menos 1 item.");
            return;
        }
        setItensEdicao(itensEdicao.filter((it) => it.id !== id));
    };

    const totalEdicao = itensEdicao.reduce((soma, it) => soma + parseValor(it.valor), 0);

    const handleSalvarEdicao = async () => {
        if (!orcamentoEmEdicao) return;

        const itensValidos = itensEdicao.filter((i) => i.descricao.trim() && parseValor(i.valor) > 0);
        if (itensValidos.length === 0) {
            Alert.alert("Atenção", "Adicione ao menos um item com descrição e valor maior que zero.");
            return;
        }

        const validadeApi = parseDataParaApi(validadeEdicao);
        if (validadeApi === "INVALIDA") {
            Alert.alert("Atenção", "Informe a validade no formato DD/MM/AAAA ou deixe em branco.");
            return;
        }

        setSalvando(true);
        try {
            const payload = {
                cliente: orcamentoEmEdicao.cliente,
                numero: orcamentoEmEdicao.numero,
                status: "PENDENTE",
                validade: validadeApi,
                itens: itensValidos.map((i) => ({
                    descricao: i.descricao.trim(),
                    valor: parseValor(i.valor).toFixed(2),
                })),
                notas: observacoesEdicao.trim() ? [{ texto: observacoesEdicao.trim() }] : [],
            };

            await api.put(`/orcamentos/${orcamentoEmEdicao.id}/`, payload);
            Alert.alert(
                "Sucesso",
                "Orçamento atualizado! O status voltou para Pendente para nova aprovação do cliente."
            );
            fecharModal();
            carregarOrcamentos();
        } catch (error) {
            Alert.alert("Erro ao atualizar", error.message || "Não foi possível salvar as alterações.");
        } finally {
            setSalvando(false);
        }
    };

    const handleExcluirOrcamento = (id, numero) => {
        Alert.alert(
            "Excluir Orçamento",
            `Deseja realmente excluir o Orçamento #${numero}?`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Excluir",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await api.delete(`/orcamentos/${id}/`);
                            carregarOrcamentos();
                        } catch (error) {
                            Alert.alert("Erro", "Não foi possível excluir: " + error.message);
                        }
                    }
                }
            ]
        );
    };

    const termo = busca.trim().toLowerCase();

    const filtrados = orcamentos.filter((item) => {
        const statusItem = (item.status || "").toUpperCase();
        const passaAba = aba === "Todos" || statusItem === TAB_STATUS[aba];

        const nomeCliente = (item.nome_cliente || "").toLowerCase();
        const descricoes = (item.itens || []).map((i) => (i.descricao || "").toLowerCase()).join(" ");
        const numero = String(item.numero || "");

        const passaBusca = !termo || nomeCliente.includes(termo) || descricoes.includes(termo) || numero.includes(termo);

        return passaAba && passaBusca;
    });

    return (
        <SafeAreaView style={styles.background}>
            {/* CABEÇALHO */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <TouchableOpacity onPress={() => navigation.navigate("Dashboard")} style={styles.backBtn}>
                        <Feather name="arrow-left" size={22} color="#F8FAFC" />
                    </TouchableOpacity>
                    <Text style={styles.title}>Orçamentos</Text>
                </View>

                <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate("NovoOrcamento")}>
                    <Feather name="plus" size={20} color="#0F172A" />
                </TouchableOpacity>
            </View>

            <SearchInput
                value={busca}
                onChangeText={setBusca}
                placeholder="Buscar cliente, serviço ou nº..."
            />

            <View style={styles.block}>
                <SegmentedTabs options={TABS} selected={aba} onSelect={setAba} />
            </View>

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#FAF9F6" />
                </View>
            ) : (
                <ScrollView
                    style={styles.list}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FAF9F6" />
                    }
                >
                    {filtrados.map((item) => {
                        const primeiroServico = (item.itens && item.itens[0]?.descricao) || "Serviços diversos";
                        return (
                            <OrcamentoCard
                                key={item.id}
                                cliente={item.nome_cliente || `Orçamento #${item.numero}`}
                                servico={primeiroServico}
                                valor={formatMoeda(item.calcular_total)}
                                status={item.status}
                                data={formatDataExibicao(item.data_emissao)}
                                onEdit={() => abrirModoEdicao(item)}
                                onDelete={() => handleExcluirOrcamento(item.id, item.numero)}
                                onPress={() => navigation.navigate("ResumoOrcamento", { orcamento: item })}
                            />
                        );
                    })}

                    {filtrados.length === 0 && !loading && (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="document-text-outline" size={48} color="#64748B" />
                            <Text style={styles.empty}>Nenhum orçamento encontrado.</Text>
                            <TouchableOpacity
                                style={styles.emptyBtn}
                                onPress={() => navigation.navigate("NovoOrcamento")}
                            >
                                <Text style={styles.emptyBtnText}>+ Criar Novo Orçamento</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            )}

            {/* MODAL DE EDIÇÃO DE ORÇAMENTO */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={fecharModal}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>
                                    Editar Orçamento #{orcamentoEmEdicao?.numero}
                                </Text>
                                <Text style={styles.modalSubtitle}>
                                    {orcamentoEmEdicao?.nome_cliente || "Cliente"}
                                </Text>
                            </View>
                            <TouchableOpacity onPress={fecharModal}>
                                <Feather name="x" size={22} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            <LabeledInput
                                label="Validade (opcional)"
                                placeholder="DD/MM/AAAA"
                                value={validadeEdicao}
                                onChangeText={setValidadeEdicao}
                                keyboardType="numbers-and-punctuation"
                            />

                            <Text style={styles.fieldLabel}>Itens do Serviço</Text>
                            {itensEdicao.map((it) => (
                                <ItemCard
                                    key={it.id}
                                    descricao={it.descricao}
                                    valor={it.valor}
                                    onChangeDescricao={(txt) => updateItemEdicao(it.id, "descricao", txt)}
                                    onChangeValor={(txt) => updateItemEdicao(it.id, "valor", txt)}
                                    onRemove={() => removeItemEdicao(it.id)}
                                />
                            ))}

                            <AddItemButton title="Adicionar serviço" onPress={addItemEdicao} />

                            <LabeledInput
                                label="Observações (opcional)"
                                placeholder="Ex: Prazo de execução, condições ou detalhes do atendimento..."
                                value={observacoesEdicao}
                                onChangeText={setObservacoesEdicao}
                                multiline
                                numberOfLines={3}
                                style={{ marginTop: 14, marginBottom: 4 }}
                            />

                            <View style={styles.totalRow}>
                                <Text style={styles.totalLabel}>Total atualizado</Text>
                                <Text style={styles.totalValue}>{formatMoeda(totalEdicao)}</Text>
                            </View>

                            <ButtonPrimary
                                title={salvando ? "Salvando..." : "Salvar Alterações"}
                                onPress={handleSalvarEdicao}
                                style={{ marginTop: 12, marginBottom: 12 }}
                            />
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
        backgroundColor: "#0F172A",
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 16,
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    backBtn: {
        padding: 4,
    },
    title: {
        color: "#F8FAFC",
        fontSize: 24,
        fontFamily: "PlusJakartaSans_700Bold",
    },
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: "#FAF9F6",
        justifyContent: "center",
        alignItems: "center",
    },
    block: {
        marginTop: 12,
    },
    list: {
        marginTop: 16,
    },
    centerContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 40,
    },
    emptyContainer: {
        alignItems: "center",
        justifyContent: "center",
        marginTop: 60,
        gap: 12,
    },
    empty: {
        color: "#94A3B8",
        textAlign: "center",
        fontFamily: "PlusJakartaSans_700Bold",
        fontSize: 14,
    },
    emptyBtn: {
        marginTop: 8,
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 12,
        backgroundColor: "#1E293B",
    },
    emptyBtnText: {
        color: "#F8FAFC",
        fontSize: 13,
        fontFamily: "PlusJakartaSans_700Bold",
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: "#1E293B",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: "88%",
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 18,
    },
    modalTitle: {
        color: "#F8FAFC",
        fontSize: 18,
        fontFamily: "PlusJakartaSans_700Bold",
    },
    modalSubtitle: {
        color: "#94A3B8",
        fontSize: 13,
        fontFamily: "PlusJakartaSans_700Bold",
        marginTop: 2,
    },
    fieldLabel: {
        color: "#94A3B8",
        fontSize: 12,
        fontFamily: "PlusJakartaSans_700Bold",
        marginBottom: 8,
        marginTop: 4,
    },
    totalRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 16,
        marginBottom: 6,
        paddingTop: 14,
        borderTopWidth: 1,
        borderTopColor: "#334155",
    },
    totalLabel: {
        color: "#94A3B8",
        fontSize: 13,
        fontFamily: "PlusJakartaSans_700Bold",
    },
    totalValue: {
        color: "#F8FAFC",
        fontSize: 18,
        fontFamily: "PlusJakartaSans_700Bold",
    },
});
